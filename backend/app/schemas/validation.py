from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ValidationIssueBase(BaseModel):
    issue_type: str
    field_name: Optional[str] = None
    description: str
    severity: str
    detected_value: Optional[str] = None
    expected_value: Optional[str] = None
    resolved: bool = False

class ValidationIssueResponse(ValidationIssueBase):
    id: int
    document_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
