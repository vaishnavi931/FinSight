import re
from datetime import datetime
from app.services.extractors.normalization import normalize_currency, normalize_date, normalize_account_number

def get_similarity(s1: str, s2: str) -> float:
    """Computes Levenshtein distance similarity ratio between two strings."""
    s1 = s1.lower().strip()
    s2 = s2.lower().strip()
    if not s1 or not s2:
        return 0.0
    if s1 == s2:
        return 1.0
        
    if len(s1) > len(s2):
        s1, s2 = s2, s1
        
    distances = range(len(s1) + 1)
    for i2, c2 in enumerate(s2):
        distances_ = [i2+1]
        for i1, c1 in enumerate(s1):
            if c1 == c2:
                distances_.append(distances[i1])
            else:
                distances_.append(1 + min((distances[i1], distances[i1 + 1], distances_[-1])))
        distances = distances_
    lev_dist = distances[-1]
    return 1.0 - (lev_dist / max(len(s1), len(s2)))

def parse_field(text: str, label_patterns: list, fuzzy_targets: list = None, is_currency=False, is_account_number=False, is_pan=False, target_name: str = "") -> dict:
    """
    Parses a field from multi-page text line by line.
    Uses regex matching first, and falls back to fuzzy matching using edit distance similarity.
    """
    pages = text.split("--- PAGE ")
    compiled_patterns = [re.compile(p, re.I) for p in label_patterns]
    
    # 1. Regex Attempt
    for page_part in pages:
        if not page_part.strip():
            continue
            
        page_num = 1
        lines = page_part.split("\n")
        header_line = lines[0].strip()
        
        if header_line.endswith("---"):
            page_num_str = header_line.replace("---", "").strip()
            if page_num_str.isdigit():
                page_num = int(page_num_str)
                lines = lines[1:]
                
        for line in lines:
            stripped_line = line.strip()
            if not stripped_line or "--- PAGE" in stripped_line:
                continue
                
            # Exclude confusion rules for regex too
            lower_line = stripped_line.lower()
            if target_name == "Total" and ("subtotal" in lower_line or "sub-total" in lower_line or "tax" in lower_line):
                continue
            if target_name == "Subtotal" and "subtotal" not in lower_line and "total" in lower_line:
                continue
            if target_name == "Invoice Number" and any(p in lower_line for p in ["phone", "tel", "mobile", "account", "a/c"]):
                continue
            if target_name == "Vendor" and any(p in lower_line for p in ["to:", "billed to", "customer", "buyer", "receiver"]):
                continue
                
            for pattern in compiled_patterns:
                match = pattern.search(stripped_line)
                if match:
                    raw_val = match.group(1).strip() if match.groups() else ""
                    if not raw_val:
                        continue
                        
                    # Verify currency fields contain numbers
                    if is_currency and not re.search(r'\d', raw_val):
                        continue
                        
                    # Normalize
                    normalized_val = raw_val
                    if is_currency:
                        normalized_val = normalize_currency(raw_val)
                    elif is_account_number:
                        normalized_val = normalize_account_number(raw_val)
                    elif is_pan:
                        normalized_val = raw_val.upper().strip()
                        
                    confidence_score = 0.95
                    confidence_level = "HIGH"
                    
                    if is_currency and (not normalized_val or normalized_val == "None"):
                        confidence_score = 0.4
                        confidence_level = "LOW"
                    elif len(raw_val) < 2:
                        confidence_score = 0.4
                        confidence_level = "LOW"
                        
                    return {
                        "value": normalized_val or raw_val,
                        "confidence": confidence_score,
                        "confidence_level": confidence_level,
                        "page_number": page_num,
                        "evidence_text": stripped_line[:255]
                    }

    # 2. Fuzzy Match Attempt (Fallback)
    if fuzzy_targets:
        for page_part in pages:
            if not page_part.strip():
                continue
                
            page_num = 1
            lines = page_part.split("\n")
            header_line = lines[0].strip()
            
            if header_line.endswith("---"):
                page_num_str = header_line.replace("---", "").strip()
                if page_num_str.isdigit():
                    page_num = int(page_num_str)
                    lines = lines[1:]
                    
            for line in lines:
                stripped_line = line.strip()
                if not stripped_line or "--- PAGE" in stripped_line:
                    continue
                
                parts = []
                for sep in [":", "-", "=", "|"]:
                    if sep in stripped_line:
                        parts = stripped_line.split(sep, 1)
                        break
                        
                if len(parts) == 2:
                    left, right = parts[0].strip(), parts[1].strip()
                    lower_left = left.lower()
                    
                    # Prevent confusion
                    if target_name == "Total" and ("subtotal" in lower_left or "sub-total" in lower_left or "tax" in lower_left):
                        continue
                    if target_name == "Subtotal" and "subtotal" not in lower_left and "total" in lower_left:
                        continue
                    if target_name == "Invoice Number" and any(p in lower_left for p in ["phone", "tel", "mobile", "account", "a/c"]):
                        continue
                    if target_name == "Vendor" and any(p in lower_left for p in ["to:", "billed to", "customer", "buyer", "receiver"]):
                        continue
                        
                    for target in fuzzy_targets:
                        sim = get_similarity(left, target)
                        if sim >= 0.72:
                            val_match = re.search(r'([\w\d\.,\-₹\$]+)', right)
                            if val_match:
                                raw_val = val_match.group(1).strip()
                                
                                if is_currency and not re.search(r'\d', raw_val):
                                    continue
                                    
                                normalized_val = raw_val
                                if is_currency:
                                    normalized_val = normalize_currency(raw_val)
                                elif is_account_number:
                                    normalized_val = normalize_account_number(raw_val)
                                elif is_pan:
                                    normalized_val = raw_val.upper().strip()
                                    
                                return {
                                    "value": normalized_val or raw_val,
                                    "confidence": sim,
                                    "confidence_level": "MEDIUM" if sim >= 0.85 else "LOW",
                                    "page_number": page_num,
                                    "evidence_text": stripped_line[:255]
                                }
                    
    return {
        "value": None,
        "confidence": 0.0,
        "confidence_level": "MISSING",
        "page_number": 1,
        "evidence_text": "Field not found in search patterns."
    }

def extract_bank_statement(text: str) -> dict:
    """Extracts Bank Statement fields and transactions."""
    fields = {}
    
    patterns = {
        "Account Holder": [
            r'(?:Account\s*Holder|Customer\s*Name|Name|Attention|To)[\s:]*([A-Za-z\s\.]+)',
            r'(?:Mr\.|Ms\.|Mrs\.)\s*([A-Za-z\s\.]+)'
        ],
        "Account Number": [
            r'(?:Account\s*(?:Number|No\.?)|A/C\s*(?:Number|No\.?))[\s:]*([A-Za-z0-9-\s]+)',
            r'\b[0-9]{9,18}\b'
        ],
        "Bank Name": [
            r'([A-Za-z\s&]+BANK[A-Za-z\s]*)',
            r'(?:First\s*Bank\s*of\s*[A-Za-z]+)'
        ],
        "Statement Period": [
            r'(?:Statement\s*Period|Period)[\s:]*([\d\w\s\-\.\/]+to[\d\w\s\-\.\/]+)',
            r'(\d{4}[-./]\d{2}[-./]\d{2}[\s]*to[\s]*\d{4}[-./]\d{2}[-./]\d{2})'
        ],
        "Opening Balance": [
            r'(?:Opening|Previous|Start|Opening\s*Credit)\s*Balance[\s:]*(?:INR|Rs\.?|₹|\$)?\s*([\d.,]+)'
        ],
        "Closing Balance": [
            r'(?:Closing|Ending|Current|Closing\s*Credit)\s*Balance[\s:]*(?:INR|Rs\.?|₹|\$)?\s*([\d.,]+)'
        ]
    }
    
    fuzzy = {
        "Account Holder": ["account holder", "customer name", "name", "attention", "to"],
        "Account Number": ["account number", "account no", "ac no", "ac number"],
        "Bank Name": ["bank name", "bank"],
        "Statement Period": ["statement period", "period", "statement date"],
        "Opening Balance": ["opening balance", "previous balance", "start balance", "opening credit balance"],
        "Closing Balance": ["closing balance", "ending balance", "current balance", "closing credit balance"]
    }
    
    fields["Account Holder"] = parse_field(text, patterns["Account Holder"], fuzzy["Account Holder"], target_name="Account Holder")
    fields["Account Number"] = parse_field(text, patterns["Account Number"], fuzzy["Account Number"], is_account_number=True, target_name="Account Number")
    fields["Bank Name"] = parse_field(text, patterns["Bank Name"], fuzzy["Bank Name"], target_name="Bank Name")
    fields["Statement Period"] = parse_field(text, patterns["Statement Period"], fuzzy["Statement Period"], target_name="Statement Period")
    fields["Opening Balance"] = parse_field(text, patterns["Opening Balance"], fuzzy["Opening Balance"], is_currency=True, target_name="Opening Balance")
    fields["Closing Balance"] = parse_field(text, patterns["Closing Balance"], fuzzy["Closing Balance"], is_currency=True, target_name="Closing Balance")
    
    # Post-process fallback for Account Holder if missing
    if fields["Account Holder"]["confidence_level"] == "MISSING":
        lines = text.split("\n")
        for line in lines:
            line = line.strip()
            if line and line.isupper() and 8 < len(line) < 30 and 'BANK' not in line and 'STATEMENT' not in line and not re.search(r'\d', line) and '---' not in line:
                fields["Account Holder"] = {
                    "value": line,
                    "confidence": 0.7,
                    "confidence_level": "MEDIUM",
                    "page_number": 1,
                    "evidence_text": line
                }
                break

    # Transactions
    transactions = []
    lines = text.split('\n')
    date_pattern = re.compile(
        r'^(\d{1,4}[-/]\d{1,2}[-/]\d{1,4}'
        r'|\d{2}[-/][A-Za-z]{3}[-/]\d{4}'
        r'|\d{2}\s[A-Za-z]{3}\s\d{4})'
    )    
    for line in lines:
        line = line.strip()
        if not line or "--- PAGE" in line or "STATEMENT" in line:
            continue
            
        date_match = date_pattern.search(line)
        if date_match:
            date_str = date_match.group(1)
            rest = line[len(date_str):].strip()
            
            amounts = re.findall(r'[\d.,]{3,}', rest)
            desc = rest
            for amt in amounts:
                desc = desc.replace(amt, '').strip()
                
            debit = None
            credit = None
            balance = None
            
            if len(amounts) >= 1:
                if len(amounts) == 3:
                    debit = normalize_currency(amounts[0])
                    credit = normalize_currency(amounts[1])
                    balance = normalize_currency(amounts[2])
                elif len(amounts) == 2:
                    amt = normalize_currency(amounts[0])
                    balance = normalize_currency(amounts[1])
                    if any(w in desc.lower() for w in ["deposit", "credit", "salary", "payroll"]):
                        credit = amt
                    else:
                        debit = amt
                elif len(amounts) == 1:
                    amt = normalize_currency(amounts[0])
                    if any(w in desc.lower() for w in ["deposit", "credit", "salary", "payroll"]):
                        credit = amt
                    else:
                        debit = amt
                        
            if debit or credit or balance:
                transactions.append({
                    "transaction_date": normalize_date(date_str),
                    "description": desc[:255],
                    "debit": float(debit) if debit else None,
                    "credit": float(credit) if credit else None,
                    "balance": float(balance) if balance else None
                })
                
    if fields["Closing Balance"]["confidence_level"] == "MISSING" and transactions:
        last_txn = transactions[-1]
        if last_txn.get("balance"):
            fields["Closing Balance"] = {
                "value": str(last_txn["balance"]),
                "confidence": 0.8,
                "confidence_level": "MEDIUM",
                "page_number": 1,
                "evidence_text": f"Inferred from last transaction: {last_txn['description']}"
            }
            
    return {"fields": fields, "transactions": transactions}

def extract_salary_slip(text: str) -> dict:
    """Extracts Salary Slip fields."""
    fields = {}
    
    patterns = {
        "Employee Name": [
            r'(?:Employee\s*Name|Name|Employee)[\s:]*([A-Za-z\s\.]+)'
        ],
        "Employee ID": [
            r'(?:Employee\s*ID|Emp\s*ID|Employee\s*(?:No|Number))[\s:]*([\w\d-]+)'
        ],
        "Company Name": [
            r'(?:Company\s*Name|Company|Employer|Employer\s*Name)[\s:]*([A-Za-z\s\.,]+)'
        ],
        "Salary Month": [
            r'(?:Salary\s*Month|Month|Pay\s*Period|Pay\s*Date)[\s:]*([\w\d\s,\-\./]+)'
        ],
        "Basic Salary": [
            r'(?:Basic\s*Salary|Basic\s*Pay|Basic)[\s:]*([\d.,]+)'
        ],
        "Gross Salary": [
            r'(?:Gross\s*(?:Salary|Pay|Earnings)|Total\s*Earnings)[\s:]*([\d.,]+)'
        ],
        "Net Salary": [
            r'(?:Net\s*(?:Salary|Pay|Earnings)|Take\s*Home\s*(?:Pay)?|Net\s*Pay\s*Amount)[\s:]*([\d.,]+)'
        ],
        "Deductions": [
            r'(?:Total\s*Deductions|Deductions)[\s:]*([\d.,]+)'
        ],
        "PAN": [
            r'(?:PAN|Permanent\s*Account\s*Number)[\s:]*([A-Z]{5}\d{4}[A-Z]{1})'
        ],
        "Bank Account": [
            r'(?:Bank\s*Account|Account\s*(?:Number|No\.?)|A/C\s*(?:Number|No\.?))[\s:]*([A-Za-z0-9-\s]+)'
        ]
    }
    
    fuzzy = {
        "Employee Name": ["employee name", "name", "employee"],
        "Employee ID": ["employee id", "emp id", "employee no", "employee number"],
        "Company Name": ["company name", "company", "employer", "employer name"],
        "Salary Month": ["salary month", "month", "pay period", "pay date"],
        "Basic Salary": ["basic salary", "basic pay", "basic"],
        "Gross Salary": ["gross salary", "gross pay", "gross earnings", "total earnings"],
        "Net Salary": ["net salary", "net pay", "net earnings", "take home pay", "net pay amount"],
        "Deductions": ["total deductions", "deductions", "deduction"],
        "PAN": ["pan", "permanent account number", "pan card"],
        "Bank Account": ["bank account", "account number", "account no", "ac no", "ac number"]
    }
    
    for f_name, pat_list in patterns.items():
        is_cur = f_name in ["Basic Salary", "Gross Salary", "Net Salary", "Deductions"]
        is_acc = f_name == "Bank Account"
        is_pan = f_name == "PAN"
        fields[f_name] = parse_field(text, pat_list, fuzzy[f_name], is_currency=is_cur, is_account_number=is_acc, is_pan=is_pan, target_name=f_name)
        
    return {"fields": fields, "transactions": []}

def extract_invoice(text: str) -> dict:
    """Extracts Invoice fields."""
    fields = {}
    
    patterns = {
        "Vendor": [
            r'(?:Vendor|Seller|From|Billed\s*By)[\s:]*([A-Za-z\s\.,&]+)'
        ],
        "Invoice Number": [
            r'(?:Invoice\s*(?:Number|No\.?)|Invoice\s*(?:Number|No)|Inv\s*(?:Number|No\.?))[\s:]*([\w\d-]+)'
        ],
        "Invoice Date": [
            r'(?:Invoice\s*Date|Date|Billing\s*Date)[\s:]*([\w\d\s,\-\./]+)'
        ],
        "GSTIN": [
            r'(?:GSTIN|GST\s*(?:Number|No\.?))[\s:]*([\w\d]+)'
        ],
        "Subtotal": [
            r'(?:Subtotal|Sub-total|Net\s*Amount)[\s:]*([\d.,]+)'
        ],
        "Tax": [
            r'(?:Tax|GST|VAT|CGST/SGST)[\s:]*([\d.,]+)'
        ],
        "Total": [
            r'(?:Total|Total\s*Amount|Amount\s*Due|Gross\s*Amount)[\s:]*([\d.,]+)'
        ]
    }
    
    fuzzy = {
        "Vendor": ["vendor", "seller", "from", "billed by"],
        "Invoice Number": ["invoice number", "invoice no", "inv no", "invoice number."],
        "Invoice Date": ["invoice date", "date", "billing date"],
        "GSTIN": ["gstin", "gst number", "gst no", "gstin no"],
        "Subtotal": ["subtotal", "sub-total", "net amount"],
        "Tax": ["tax", "gst", "vat", "cgst/sgst"],
        "Total": ["total", "total amount", "amount due", "gross amount"]
    }
    
    for f_name, pat_list in patterns.items():
        is_cur = f_name in ["Subtotal", "Tax", "Total"]
        fields[f_name] = parse_field(text, pat_list, fuzzy[f_name], is_currency=is_cur, target_name=f_name)
        
    return {"fields": fields, "transactions": []}

def extract_loan_document(text: str) -> dict:
    """Extracts Loan Document fields."""
    fields = {}
    
    patterns = {
        "Applicant": [
            r'(?:Applicant|Borrower|Customer\s*Name)[\s:]*([A-Za-z\s]+)'
        ],
        "Loan Amount": [
            r'(?:Loan\s*Amount|Principal|Principal\s*Amount)[\s:]*([\d.,]+)'
        ],
        "Interest Rate": [
            r'(?:Interest\s*Rate|Rate|ROI|ROI\s*\(%\))[\s:]*([\d\.,%\s]+)'
        ],
        "Tenure": [
            r'(?:Tenure|Term|Loan\s*Term)[\s:]*([\d\s\w\-\./]+)'
        ],
        "EMI": [
            r'(?:EMI|Monthly\s*Payment|Installment)[\s:]*([\d.,]+)'
        ]
    }
    
    fuzzy = {
        "Applicant": ["applicant", "borrower", "customer name"],
        "Loan Amount": ["loan amount", "principal", "principal amount"],
        "Interest Rate": ["interest rate", "rate", "roi", "roi (%)"],
        "Tenure": ["tenure", "term", "loan term"],
        "EMI": ["emi", "monthly payment", "installment"]
    }
    
    for f_name, pat_list in patterns.items():
        is_cur = f_name in ["Loan Amount", "EMI"]
        fields[f_name] = parse_field(text, pat_list, fuzzy[f_name], is_currency=is_cur, target_name=f_name)
        
    return {"fields": fields, "transactions": []}

def extract_insurance_form(text: str) -> dict:
    """Extracts Insurance Form fields."""
    fields = {}
    
    patterns = {
        "Policy Holder": [
            r'(?:Policy\s*Holder|Insured|Policyholder|Name\s*of\s*Insured)[\s:]*([A-Za-z\s]+)'
        ],
        "Policy Number": [
            r'(?:Policy\s*(?:Number|No\.?)|Policy\s*No)[\s:]*([\w\d-]+)'
        ],
        "Premium": [
            r'(?:Premium|Premium\s*Amount|Installment\s*Premium)[\s:]*([\d.,]+)'
        ],
        "Coverage": [
            r'(?:Coverage|Coverage\s*Amount|Sum\s*Insured|Limit)[\s:]*([\d.,]+)'
        ]
    }
    
    fuzzy = {
        "Policy Holder": ["policy holder", "insured", "policyholder", "name of insured"],
        "Policy Number": ["policy number", "policy no", "policy no"],
        "Premium": ["premium", "premium amount", "installment premium"],
        "Coverage": ["coverage", "coverage amount", "sum insured", "limit"]
    }
    
    for f_name, pat_list in patterns.items():
        is_cur = f_name in ["Premium", "Coverage"]
        fields[f_name] = parse_field(text, pat_list, fuzzy[f_name], is_currency=is_cur, target_name=f_name)
        
    return {"fields": fields, "transactions": []}

def extract_fields_by_type(doc_type: str, text: str) -> dict:
    """Router for extractors based on document type."""
    if doc_type == "BANK_STATEMENT": return extract_bank_statement(text)
    elif doc_type == "SALARY_SLIP": return extract_salary_slip(text)
    elif doc_type == "INVOICE": return extract_invoice(text)
    elif doc_type == "LOAN_DOCUMENT": return extract_loan_document(text)
    elif doc_type == "INSURANCE_FORM": return extract_insurance_form(text)
    else: return {"fields": {}, "transactions": []}
