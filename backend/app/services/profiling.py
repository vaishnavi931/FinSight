from app.core.database import SessionLocal
from app.models.document import Document
from app.models.extracted_field import ExtractedField
from app.models.financial_profile import FinancialProfile, profile_documents
from app.models.transaction import Transaction
from datetime import datetime
import re

def generate_financial_profile():
    """
    Groups all completed documents by the person's name and generates/updates
    a FinancialProfile for each person.
    """
    db = SessionLocal()
    try:
        # Clear all existing document-profile associations to prevent UNIQUE constraint failures
        db.execute(profile_documents.delete())
        
        # 1. Get all completed documents
        docs = db.query(Document).filter(Document.processing_status == "COMPLETED").all()
        if not docs:
            # If no completed documents, delete all profiles
            db.query(FinancialProfile).delete()
            db.commit()
            return
            
        # 2. Group documents by person name
        grouped_docs = {} # canonical_name -> list of documents
        
        for doc in docs:
            # Query extracted fields for name identifiers
            name_fields = db.query(ExtractedField).filter(
                ExtractedField.document_id == doc.id,
                ExtractedField.field_name.in_(["Employee Name", "Account Holder", "Applicant", "Policy Holder", "Policy Holder Name", "Name"])
            ).all()
            
            person_name = None
            for f in name_fields:
                val = f.field_value
                if val and val.strip() and val.strip().lower() not in ["none", "unknown", "—", "not detected"]:
                    person_name = val.strip()
                    break
            
            if not person_name:
                person_name = "Unknown"
                
            # Canonical representation (title case)
            canonical_name = person_name.title()
            if canonical_name not in grouped_docs:
                grouped_docs[canonical_name] = []
            grouped_docs[canonical_name].append(doc)
            
        # 3. Process each person's profile
        active_profile_names = set(grouped_docs.keys())
        existing_profiles = {p.profile_name: p for p in db.query(FinancialProfile).all()}
        
        for name, doc_list in grouped_docs.items():
            profile = existing_profiles.get(name)
            if not profile:
                profile = FinancialProfile(profile_name=name, full_name=name)
                db.add(profile)
                
            # Associate documents with this profile
            profile.documents = doc_list
            
            # Gather extracted fields for all documents in this group
            doc_ids = [d.id for d in doc_list]
            fields = db.query(ExtractedField).filter(ExtractedField.document_id.in_(doc_ids)).all()
            
            # Reset properties for fresh calculation
            profile.pan = None
            profile.bank_name = None
            profile.account_number = None
            profile.employer_name = None
            profile.monthly_salary = None
            profile.monthly_emi = None
            profile.loan_amount = None
            profile.insurance_coverage = None
            profile.average_monthly_credit = None
            profile.average_monthly_debit = None
            profile.insurance_type = None
            
            total_income = 0.0
            total_emi = 0.0
            total_loan = 0.0
            total_coverage = 0.0
            
            for f in fields:
                val = f.field_value
                if not val or val.strip().lower() in ["none", "unknown", "—", "not detected"]:
                    continue
                    
                if f.field_name == "PAN" and not profile.pan:
                    profile.pan = val
                elif f.field_name == "Bank Name" and not profile.bank_name:
                    profile.bank_name = val
                elif f.field_name in ["Account Number", "Bank Account"] and not profile.account_number:
                    profile.account_number = val
                elif f.field_name in ["Company Name", "Employer", "Vendor"] and not profile.employer_name:
                    profile.employer_name = val
                elif f.field_name == "Policy Number" and not profile.insurance_type:
                    profile.insurance_type = "Standard Insurance"
                    
                # Aggregations
                if f.field_name == "Net Salary":
                    try:
                        total_income += float(f.normalized_value or val)
                    except ValueError:
                        pass
                elif f.field_name == "EMI":
                    try:
                        total_emi += float(f.normalized_value or val)
                    except ValueError:
                        pass
                elif f.field_name == "Loan Amount":
                    try:
                        total_loan += float(f.normalized_value or val)
                    except ValueError:
                        pass
                elif f.field_name == "Coverage":
                    try:
                        total_coverage += float(f.normalized_value or val)
                    except ValueError:
                        pass
                        
            if total_income > 0:
                profile.monthly_salary = total_income
            if total_emi > 0:
                profile.monthly_emi = total_emi
            if total_loan > 0:
                profile.loan_amount = total_loan
            if total_coverage > 0:
                profile.insurance_coverage = total_coverage
                
            # Bank statement transactions aggregation
            txns = db.query(Transaction).filter(Transaction.document_id.in_(doc_ids)).all()
            if txns:
                total_credits = sum(t.credit for t in txns if t.credit)
                total_debits = sum(t.debit for t in txns if t.debit)
                
                distinct_months = set()
                for t in txns:
                    if t.transaction_date:
                        distinct_months.add(t.transaction_date.strftime("%Y-%m"))
                months_count = len(distinct_months) if distinct_months else 1
                profile.average_monthly_credit = total_credits / months_count
                profile.average_monthly_debit = total_debits / months_count
                
            profile.updated_at = datetime.utcnow()
            
        # 4. Clean up any obsolete profiles
        for name, profile in existing_profiles.items():
            if name not in active_profile_names:
                db.delete(profile)
                
        db.commit()
        
    except Exception as e:
        print(f"Error generating financial profiles: {e}")
        db.rollback()
    finally:
        db.close()
