from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.financial_profile import FinancialProfile

from app.routes.auth import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.get("/")
def get_profiles(db: Session = Depends(get_db)):
    profiles = db.query(FinancialProfile).all()
    
    result = []
    for p in profiles:
        result.append({
            "id": p.id,
            "profile_name": p.profile_name,
            "full_name": p.full_name,
            "pan": p.pan,
            "bank_name": p.bank_name,
            "account_number": p.account_number,
            "employer_name": p.employer_name,
            "monthly_salary": float(p.monthly_salary) if p.monthly_salary else None,
            "average_monthly_credit": float(p.average_monthly_credit) if p.average_monthly_credit else None,
            "average_monthly_debit": float(p.average_monthly_debit) if p.average_monthly_debit else None,
            "loan_amount": float(p.loan_amount) if p.loan_amount else None,
            "monthly_emi": float(p.monthly_emi) if p.monthly_emi else None,
            "insurance_type": p.insurance_type,
            "insurance_coverage": float(p.insurance_coverage) if p.insurance_coverage else None,
            "created_at": p.created_at,
            "updated_at": p.updated_at,
            "documents": [
                {
                    "id": d.id,
                    "original_filename": d.original_filename,
                    "document_type": d.document_type,
                    "processing_status": d.processing_status,
                    "validation_status": d.validation_status
                } for d in p.documents
            ]
        })
    return result

@router.delete("/{profile_id}")
def delete_profile(profile_id: int, db: Session = Depends(get_db)):
    profile = db.query(FinancialProfile).filter(FinancialProfile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    db.delete(profile)
    db.commit()
    return {"status": "deleted"}
