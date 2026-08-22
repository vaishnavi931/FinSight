from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.validation_issue import ValidationIssue
from app.models.document import Document
from typing import List

from app.routes.auth import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.get("/issues")
def get_validation_issues(db: Session = Depends(get_db)):
    issues = db.query(ValidationIssue).all()
    result = []
    for issue in issues:
        document = db.query(Document).filter(Document.id == issue.document_id).first()
        result.append({
            "id": issue.id,
            "document_id": issue.document_id,
            "document_name": document.original_filename if document else "Unknown",
            "issue_type": issue.issue_type,
            "field_name": issue.field_name,
            "description": issue.description,
            "severity": issue.severity,
            "detected_value": issue.detected_value,
            "expected_value": issue.expected_value,
            "resolved": issue.resolved,
            "created_at": issue.created_at
        })
    return result
