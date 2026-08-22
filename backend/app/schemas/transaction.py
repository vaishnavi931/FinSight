from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from decimal import Decimal

class TransactionBase(BaseModel):
    transaction_date: Optional[date] = None
    description: Optional[str] = None
    credit: Optional[Decimal] = None
    debit: Optional[Decimal] = None
    balance: Optional[Decimal] = None

class TransactionResponse(TransactionBase):
    id: int
    document_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
