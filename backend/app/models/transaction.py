from sqlalchemy import Column, Integer, String, DateTime, Numeric, ForeignKey, Date
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    transaction_date = Column(Date, nullable=True)
    description = Column(String, nullable=True)
    credit = Column(Numeric(12, 2), nullable=True)
    debit = Column(Numeric(12, 2), nullable=True)
    balance = Column(Numeric(12, 2), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    document = relationship("Document", backref="transactions")
