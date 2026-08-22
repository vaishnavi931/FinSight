from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class ValidationIssue(Base):
    __tablename__ = "validation_issues"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    issue_type = Column(String, nullable=False) # MISSING, INCONSISTENT, SUSPICIOUS
    field_name = Column(String, nullable=True)
    description = Column(String, nullable=False)
    severity = Column(String, nullable=False) # LOW, MEDIUM, HIGH
    detected_value = Column(String, nullable=True)
    expected_value = Column(String, nullable=True)
    resolved = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    document = relationship("Document", backref="validation_issues")
