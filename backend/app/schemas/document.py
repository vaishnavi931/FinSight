from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ExtractedFieldBase(BaseModel):
    field_name: str
    field_value: Optional[str] = None
    normalized_value: Optional[str] = None
    confidence: Optional[float] = None
    confidence_level: Optional[str] = None
    page_number: Optional[int] = None
    evidence_text: Optional[str] = None
    is_valid: bool = True

class ExtractedFieldResponse(ExtractedFieldBase):
    id: int
    document_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class DocumentBase(BaseModel):
    original_filename: str
    document_type: str = "UNKNOWN"
    processing_status: str = "UPLOADED"
    validation_status: str = "NOT_PROCESSED"
    file_size: int

class DocumentResponse(DocumentBase):
    id: int
    uploaded_at: datetime
    processed_at: Optional[datetime] = None
    extracted_fields_count: Optional[int] = 0
    issues_count: Optional[int] = 0
    raw_text: Optional[str] = None
    
    class Config:
        from_attributes = True
        
class DocumentAnalysisResponse(BaseModel):
    document: DocumentResponse
    extracted_fields: List[ExtractedFieldResponse] = []
    # transactions and issues will be added here
