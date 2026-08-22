import sys
import os

# Ensure the backend directory is in the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.models.document import Document
from app.models.extracted_field import ExtractedField
from app.models.validation_issue import ValidationIssue
from app.models.transaction import Transaction
from app.models.financial_profile import FinancialProfile
from app.services.pipeline import process_document_pipeline

def reprocess_all():
    db = SessionLocal()
    
    print("Clearing derived data...")
    # Clear derived tables
    db.query(ExtractedField).delete()
    db.query(ValidationIssue).delete()
    db.query(Transaction).delete()
    db.query(FinancialProfile).delete()
    
    # Reset documents
    docs = db.query(Document).all()
    for doc in docs:
        doc.processing_status = "PENDING"
        doc.validation_status = "NOT_PROCESSED"
        doc.document_type = "UNKNOWN"
        print(f"Resetting document ID {doc.id} ({doc.original_filename})")
        
    db.commit()
    print("Data cleared.\n")
    
    # Reprocess
    for doc in docs:
        print(f"Reprocessing document ID {doc.id} ({doc.original_filename})...")
        try:
            process_document_pipeline(doc.id)
            # Re-fetch to print status
            db.refresh(doc)
            print(f"  Type: {doc.document_type}")
            print(f"  Status: {doc.processing_status}")
            print(f"  Validation: {doc.validation_status}")
            
            # Print derived stats
            fields = db.query(ExtractedField).filter(ExtractedField.document_id == doc.id).count()
            txns = db.query(Transaction).filter(Transaction.document_id == doc.id).count()
            issues = db.query(ValidationIssue).filter(ValidationIssue.document_id == doc.id).count()
            print(f"  Fields: {fields}, Transactions: {txns}, Issues: {issues}\n")
        except Exception as e:
            print(f"  Failed: {e}\n")
            
    # Check Profile
    profiles = db.query(FinancialProfile).count()
    print(f"Financial Profiles generated: {profiles}")
    
    db.close()

if __name__ == "__main__":
    reprocess_all()
