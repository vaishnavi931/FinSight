from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.document import Document
from app.models.validation_issue import ValidationIssue

from app.routes.auth import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    documents_processed = db.query(Document).filter(Document.processing_status == "COMPLETED").count()
    successfully_validated = db.query(Document).filter(Document.validation_status == "VALID").count()
    needs_review = db.query(Document).filter(Document.validation_status == "NEEDS_REVIEW").count()
    issues_detected = db.query(ValidationIssue).count()
    
    # Get recent documents
    recent_documents = db.query(Document).order_by(Document.uploaded_at.desc()).limit(5).all()
    
    # Calculate counts by type
    doc_types = db.query(Document.document_type).all()
    type_counts = {}
    for (t,) in doc_types:
        type_counts[t] = type_counts.get(t, 0) + 1
        
    return {
        "documents_processed": documents_processed,
        "successfully_validated": successfully_validated,
        "needs_review": needs_review,
        "issues_detected": issues_detected,
        "recent_documents": [
            {
                "id": d.id,
                "original_filename": d.original_filename,
                "document_type": d.document_type,
                "uploaded_at": d.uploaded_at,
                "validation_status": d.validation_status,
                "processing_status": d.processing_status
            } for d in recent_documents
        ],
        "type_counts": type_counts
    }
