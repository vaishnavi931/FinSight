from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class ExtractedField(Base):
    __tablename__ = "extracted_fields"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    field_name = Column(String, nullable=False)
    field_value = Column(String, nullable=True)
    normalized_value = Column(String, nullable=True)
    confidence = Column(Float, nullable=True)
    confidence_level = Column(String, nullable=True) # HIGH, MEDIUM, LOW, MISSING
    page_number = Column(Integer, nullable=True)
    evidence_text = Column(String, nullable=True)
    is_valid = Column(Boolean, default=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    document = relationship("Document", backref="extracted_fields")
