from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

class FinancialProfileBase(BaseModel):
    profile_name: str
    full_name: Optional[str] = None
    pan: Optional[str] = None
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    employer_name: Optional[str] = None
    
    monthly_salary: Optional[Decimal] = None
    average_monthly_credit: Optional[Decimal] = None
    average_monthly_debit: Optional[Decimal] = None
    
    loan_amount: Optional[Decimal] = None
    monthly_emi: Optional[Decimal] = None
    
    insurance_type: Optional[str] = None
    insurance_coverage: Optional[Decimal] = None

class FinancialProfileResponse(FinancialProfileBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
