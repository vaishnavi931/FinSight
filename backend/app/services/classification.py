import re

def normalize_text_for_classification(text: str) -> str:
    """Normalizes OCR text to improve classification accuracy."""
    # Lowercase
    text = text.lower()
    # Remove excessive whitespace
    text = re.sub(r'\s+', ' ', text)
    # Remove repeated punctuation commonly caused by OCR on lines/boxes
    text = re.sub(r'[_.-]{2,}', ' ', text)
    # Handle common OCR confusion
    text = text.replace('account n0', 'account no')
    text = text.replace('accountn0', 'account no')
    text = text.replace('accountno', 'account no')
    return text

def classify_document(raw_text: str) -> str:
    """
    Weighted keyword-based document classification based on normalized text content.
    Returns one of: BANK_STATEMENT, SALARY_SLIP, INVOICE, LOAN_DOCUMENT, INSURANCE_FORM, UNKNOWN
    """
    text = normalize_text_for_classification(raw_text)
    
    if len(text.strip()) < 20:
        return "UNKNOWN"
        
    scores = {
        "SALARY_SLIP": 0,
        "BANK_STATEMENT": 0,
        "INVOICE": 0,
        "LOAN_DOCUMENT": 0,
        "INSURANCE_FORM": 0
    }
    
    # Weighted keywords
    keywords = {
        "SALARY_SLIP": {
            "payslip": 3, "salary slip": 3, "net pay": 3, "basic salary": 2, 
            "provident fund": 2, "gross salary": 2, "employee id": 2, "earnings": 1, "deductions": 1
        },
        "BANK_STATEMENT": {
            "checking account statement": 4, "bank statement": 3, "account statement": 3, 
            "statement period": 3, "account no": 2, "account number": 2, 
            "withdrawals": 2, "deposits": 2, "withdrawal": 2, "deposit": 2,
            "previous balance": 2, "closing balance": 2, "balance": 1, "transaction": 1
        },
        "INVOICE": {
            "invoice": 3, "bill to": 3, "gstin": 3, "purchase order": 3,
            "total due": 2, "subtotal": 2, "tax": 2, "due date": 1, "vendor": 1
        },
        "LOAN_DOCUMENT": {
            "loan agreement": 3, "sanction letter": 3, "repayment schedule": 3,
            "emi": 2, "principal amount": 2, "interest rate": 2, "tenure": 1, "borrower": 1
        },
        "INSURANCE_FORM": {
            "insurance policy": 3, "policyholder": 3, "sum assured": 3,
            "policy number": 2, "premium": 2, "insurer": 1, "insured": 1, "maturity date": 1
        }
    }
    
    matched_keywords = {}
    for doc_type, word_weights in keywords.items():
        matched_keywords[doc_type] = []
        for word, weight in word_weights.items():
            if word in text:
                scores[doc_type] += weight
                matched_keywords[doc_type].append(word)
                
    # Find the highest score
    best_match = max(scores, key=scores.get)
    if scores[best_match] >= 3: # Require at least a strong keyword or multiple weak ones
        print(f"Classification result: {best_match} (Score: {scores[best_match]})")
        print(f"Matched keywords: {matched_keywords[best_match]}")
        return best_match
        
    print(f"Classification result: UNKNOWN (Scores too low: {scores})")
    return "UNKNOWN"
