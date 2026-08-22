from app.core.database import SessionLocal
from app.models.document import Document
from app.models.extracted_field import ExtractedField
from app.models.validation_issue import ValidationIssue
from app.models.transaction import Transaction
from app.services.extraction import extract_text_from_pdf
from app.services.classification import classify_document
from app.services.extractors.document_extractors import extract_fields_by_type
from app.services.validation import validate_document_fields
from app.services.profiling import generate_financial_profile
from datetime import datetime
import json

def process_document_pipeline(document_id: int):
    """
    Main processing pipeline for a document.
    """
    db = SessionLocal()
    try:
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            return
            
        document.processing_status = "PROCESSING"
        db.commit()
        
        # 1. Text Extraction & OCR
        try:
            text = extract_text_from_pdf(document.file_path)
            document.raw_text = text
        except Exception as e:
            if "OCR engine unavailable" in str(e):
                document.processing_status = "FAILED"
                document.validation_status = "NOT_PROCESSED"
                db.commit()
                return
            else:
                text = ""
                
        if not text or len(text.strip()) == 0:
            document.processing_status = "FAILED"
            document.validation_status = "NOT_PROCESSED"
            db.commit()
            return
            
        # 2. Classification
        doc_type = classify_document(text)
        document.document_type = doc_type
        
        if doc_type == "UNKNOWN":
            document.processing_status = "COMPLETED"
            document.validation_status = "NEEDS_REVIEW"
            v_issue = ValidationIssue(
                document_id=document.id,
                issue_type="MISSING",
                field_name="DOCUMENT_TYPE",
                description="Document type could not be determined automatically.",
                severity="HIGH"
            )
            db.add(v_issue)
            db.commit()
            return
            
        # 3. Specific Extractor
        extracted_data = extract_fields_by_type(doc_type, text)
        extracted_dict = extracted_data.get("fields", {})
        transactions_list = extracted_data.get("transactions", [])
        
        # 4. Save Extracted Fields
        saved_fields = {}
        fields_count = 0
        for fname, finfo in extracted_dict.items():
            fval = finfo.get("value")
            is_valid_field = True if finfo.get("confidence_level") in ["HIGH", "MEDIUM", "LOW"] else False
            field = ExtractedField(
                document_id=document.id,
                field_name=fname,
                field_value=fval,
                normalized_value=fval,
                confidence=finfo.get("confidence"),
                confidence_level=finfo.get("confidence_level"),
                page_number=finfo.get("page_number"),
                evidence_text=finfo.get("evidence_text"),
                is_valid=is_valid_field
            )
            db.add(field)
            if is_valid_field:
                fields_count += 1
            saved_fields[fname] = fval
            
        # Save Transactions
        for txn in transactions_list:
            t_date_str = txn.get("transaction_date")
            t_date_obj = None
            if t_date_str:
                try:
                    t_date_obj = datetime.strptime(t_date_str, "%Y-%m-%d").date()
                except ValueError:
                    pass
                    
            t = Transaction(
                document_id=document.id,
                transaction_date=t_date_obj,
                description=txn.get("description"),
                debit=txn.get("debit"),
                credit=txn.get("credit"),
                balance=txn.get("balance")
            )
            db.add(t)
            
        # Flush so fields exist in DB context
        db.flush()
        
        # 5. Pipeline Logic Corrections
        if fields_count == 0:
            document.processing_status = "COMPLETED"
            document.validation_status = "NEEDS_REVIEW"
            v_issue = ValidationIssue(
                document_id=document.id,
                issue_type="MISSING",
                field_name="DOCUMENT_EXTRACTION",
                description="Structured financial information could not be reliably extracted.",
                severity="HIGH"
            )
            db.add(v_issue)
            db.commit()
            return
            
        # 6. Validation Engine
        validation_result = validate_document_fields(doc_type, saved_fields, transactions_list)
        issues = validation_result["issues"]
        stats = validation_result["stats"]
        
        # We can store stats in a JSON column or just use them for status.
        # But for MVP, issues are stored directly
        for issue in issues:
            v_issue = ValidationIssue(
                document_id=document.id,
                issue_type=issue['issue_type'],
                field_name=issue['field_name'],
                description=issue['description'],
                severity=issue['severity'],
                detected_value=issue['detected_value'],
                expected_value=issue['expected_value']
            )
            db.add(v_issue)
            
        # Determine final status
        if len(issues) > 0:
            if any(i['severity'] == 'HIGH' for i in issues):
                document.validation_status = "ISSUES_FOUND"
            else:
                document.validation_status = "NEEDS_REVIEW"
        else:
            document.validation_status = "VALID"
            
        document.processing_status = "COMPLETED"
        document.processed_at = datetime.utcnow()
        
        # 7. Commit Database Transaction
        db.commit()
        
        # 8. Regenerate Cross-Document Financial Profile
        generate_financial_profile()
        
    except Exception as e:
        print(f"Pipeline failed for document {document_id}: {e}")
        db.rollback()
        
        if document_id:
            try:
                document = db.query(Document).filter(Document.id == document_id).first()
                if document:
                    document.processing_status = "FAILED"
                    document.validation_status = "NOT_PROCESSED"
                    db.commit()
            except Exception as nested_e:
                print(f"Failed to save FAILED status: {nested_e}")
                
    finally:
        db.close()
