from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from app.core.database import get_db
from app.models.document import Document
from app.models.extracted_field import ExtractedField
from app.models.validation_issue import ValidationIssue
from app.models.transaction import Transaction
from app.schemas.document import DocumentResponse, DocumentAnalysisResponse
from sqlalchemy import func
import os
import json
from app.routes.auth import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.get("/", response_model=List[DocumentResponse])
def get_documents(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    document_type: Optional[str] = None,
    validation_status: Optional[str] = None
):
    query = db.query(Document)
    
    if document_type and document_type != 'All':
        query = query.filter(Document.document_type == document_type)
        
    if validation_status and validation_status != 'All':
        query = query.filter(Document.validation_status == validation_status)
        
    documents = query.order_by(Document.uploaded_at.desc()).offset(skip).limit(limit).all()
    
    for d in documents:
        d.extracted_fields_count = db.query(ExtractedField).filter(ExtractedField.document_id == d.id).count()
        d.issues_count = db.query(ValidationIssue).filter(ValidationIssue.document_id == d.id).count()
    return documents

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: int, db: Session = Depends(get_db)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.get("/{document_id}/analysis", response_model=dict)
def get_document_analysis(document_id: int, db: Session = Depends(get_db)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    fields = db.query(ExtractedField).filter(ExtractedField.document_id == document_id).all()
    issues = db.query(ValidationIssue).filter(ValidationIssue.document_id == document_id).all()
    transactions = db.query(Transaction).filter(Transaction.document_id == document_id).all()
    
    # Map issues by field_name for quick lookup of status
    field_issues = {}
    for i in issues:
        if i.field_name:
            field_issues[i.field_name] = i.issue_type
            
    serialized_fields = []
    for f in fields:
        status = "valid"
        if f.confidence_level == "MISSING" or not f.field_value:
            status = "missing"
        elif f.field_name in field_issues:
            issue_type = field_issues[f.field_name]
            if issue_type == "MISSING":
                status = "missing"
            elif issue_type == "INCONSISTENT":
                status = "inconsistent"
            elif issue_type == "SUSPICIOUS":
                status = "suspicious"
        elif f.confidence_level == "LOW":
            status = "low_confidence"
            
        serialized_fields.append({
            "id": f.id,
            "field_name": f.field_name,
            "field_value": f.field_value or "Not detected",
            "confidence": f.confidence,
            "confidence_level": f.confidence_level or "HIGH",
            "page_number": f.page_number or 1,
            "evidence_text": f.evidence_text or "No evidence logged.",
            "status": status
        })

    structured_data = {
        "extracted_fields": {f["field_name"]: f["field_value"] for f in serialized_fields},
        "metadata": {f["field_name"]: {"confidence": f["confidence"], "confidence_level": f["confidence_level"], "page_number": f["page_number"], "evidence_text": f["evidence_text"]} for f in serialized_fields},
        "transactions": [
            {
                "transaction_date": str(t.transaction_date) if t.transaction_date else None,
                "description": t.description,
                "credit": float(t.credit) if t.credit else None,
                "debit": float(t.debit) if t.debit else None,
                "balance": float(t.balance) if t.balance else None
            } for t in transactions
        ],
        "validation_issues": [
            {
                "issue_type": i.issue_type,
                "field_name": i.field_name,
                "description": i.description,
                "severity": i.severity,
                "detected_value": i.detected_value,
                "expected_value": i.expected_value
            } for i in issues
        ]
    }

    # We serialize manually to avoid strict pydantic issues initially
    return {
        "document": {
            "id": document.id,
            "original_filename": document.original_filename,
            "document_type": document.document_type,
            "processing_status": document.processing_status,
            "validation_status": document.validation_status,
            "uploaded_at": document.uploaded_at,
            "mime_type": document.mime_type,
            "raw_text": document.raw_text
        },
        "extracted_fields": serialized_fields,
        "extracted": [f for f in serialized_fields if f["status"] == "valid"],
        "missing": [f for f in serialized_fields if f["status"] == "missing"],
        "inconsistent": [f for f in serialized_fields if f["status"] == "inconsistent"],
        "suspicious": [f for f in serialized_fields if f["status"] == "suspicious"],
        "low_confidence": [f for f in serialized_fields if f["status"] == "low_confidence"],
        "issues": [
            {
                "id": i.id,
                "issue_type": i.issue_type,
                "field_name": i.field_name,
                "description": i.description,
                "severity": i.severity,
                "detected_value": i.detected_value,
                "expected_value": i.expected_value
            } for i in issues
        ],
        "transactions": [
            {
                "id": t.id,
                "transaction_date": str(t.transaction_date) if t.transaction_date else None,
                "description": t.description,
                "credit": float(t.credit) if t.credit else None,
                "debit": float(t.debit) if t.debit else None,
                "balance": float(t.balance) if t.balance else None
            } for t in transactions
        ],
        "structured_json": json.dumps(structured_data, indent=2)
    }

@router.delete("/{document_id}")
def delete_document(document_id: int, db: Session = Depends(get_db)):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Remove file from disk
    if os.path.exists(document.file_path):
        try:
            os.remove(document.file_path)
        except Exception as e:
            pass # Continue deletion from DB even if file is missing/locked
            
    # Manually delete child records first to avoid foreign key / nullification constraint errors
    db.query(ExtractedField).filter(ExtractedField.document_id == document_id).delete()
    db.query(Transaction).filter(Transaction.document_id == document_id).delete()
    db.query(ValidationIssue).filter(ValidationIssue.document_id == document_id).delete()
    
    # Delete from profile-document link table
    from app.models.financial_profile import profile_documents
    db.execute(profile_documents.delete().where(profile_documents.c.document_id == document_id))
            
    db.delete(document)
    db.commit()
    
    # Regenerate Financial Profiles to update in real-time
    from app.services.profiling import generate_financial_profile
    generate_financial_profile()
    
    return {"status": "deleted"}
