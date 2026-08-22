from sqlalchemy import Column, Integer, String, DateTime, Float
from sqlalchemy.sql import func
from app.core.database import Base

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    original_filename = Column(String, nullable=False)
    stored_filename = Column(String, nullable=False, unique=True)
    file_path = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False)
    document_type = Column(String, nullable=False, default="UNKNOWN")  # BANK_STATEMENT, SALARY_SLIP, INVOICE, LOAN_DOCUMENT, INSURANCE_FORM, UNKNOWN
    processing_status = Column(String, nullable=False, default="UPLOADED") # UPLOADED, PROCESSING, COMPLETED, FAILED
    validation_status = Column(String, nullable=False, default="NOT_PROCESSED") # VALID, NEEDS_REVIEW, ISSUES_FOUND, NOT_PROCESSED
    raw_text = Column(String, nullable=True)
    
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)
