from sqlalchemy import Column, Integer, String, DateTime, Numeric, Table, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

profile_documents = Table(
    "profile_documents",
    Base.metadata,
    Column("profile_id", Integer, ForeignKey("financial_profiles.id", ondelete="CASCADE"), primary_key=True),
    Column("document_id", Integer, ForeignKey("documents.id", ondelete="CASCADE"), primary_key=True)
)

class FinancialProfile(Base):
    __tablename__ = "financial_profiles"

    id = Column(Integer, primary_key=True, index=True)
    profile_name = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    pan = Column(String, nullable=True)
    bank_name = Column(String, nullable=True)
    account_number = Column(String, nullable=True)
    employer_name = Column(String, nullable=True)
    
    monthly_salary = Column(Numeric(12, 2), nullable=True)
    average_monthly_credit = Column(Numeric(12, 2), nullable=True)
    average_monthly_debit = Column(Numeric(12, 2), nullable=True)
    
    loan_amount = Column(Numeric(12, 2), nullable=True)
    monthly_emi = Column(Numeric(12, 2), nullable=True)
    
    insurance_type = Column(String, nullable=True)
    insurance_coverage = Column(Numeric(12, 2), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    documents = relationship("Document", secondary=profile_documents, backref="profiles")
