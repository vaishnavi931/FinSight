import statistics

def validate_document_fields(doc_type: str, extracted_fields: dict, transactions: list) -> dict:
    """
    Validates extracted fields and returns validation statistics and a list of ValidationIssue dictionaries.
    """
    issues = []
    checks_performed = 0
    
    # 1. Missing Detection
    for field_name, value in extracted_fields.items():
        checks_performed += 1
        if value is None or value == "":
            issues.append({
                "issue_type": "MISSING",
                "field_name": field_name,
                "description": f"{field_name} could not be extracted.",
                "severity": "MEDIUM",
                "detected_value": None,
                "expected_value": "Any valid value"
            })
            
    # 2. Inconsistency Detection (Only check if values are present)
    if doc_type == "SALARY_SLIP":
        net = extracted_fields.get("Net Salary")
        gross = extracted_fields.get("Gross Salary")
        if net and gross:
            checks_performed += 1
            try:
                net_val = float(net)
                gross_val = float(gross)
                if net_val > gross_val:
                    issues.append({
                        "issue_type": "INCONSISTENT",
                        "field_name": "Net Salary",
                        "description": "Net Salary is greater than Gross Salary.",
                        "severity": "HIGH",
                        "detected_value": str(net_val),
                        "expected_value": f"<= {gross_val}"
                    })
            except ValueError:
                pass

    elif doc_type == "INVOICE":
        subtotal = extracted_fields.get("Subtotal")
        tax = extracted_fields.get("Tax")
        total = extracted_fields.get("Total")
        if subtotal and tax and total:
            checks_performed += 1
            try:
                sub_val = float(subtotal)
                tax_val = float(tax)
                total_val = float(total)
                if abs((sub_val + tax_val) - total_val) > 1.0: # allow 1 for rounding
                    issues.append({
                        "issue_type": "INCONSISTENT",
                        "field_name": "Total",
                        "description": "Subtotal + Tax does not equal Total.",
                        "severity": "HIGH",
                        "detected_value": str(total_val),
                        "expected_value": str(sub_val + tax_val)
                    })
            except ValueError:
                pass
                
    elif doc_type == "BANK_STATEMENT":
        # Validate transactions
        if len(transactions) > 0:
            checks_performed += 1
            amounts = []
            
            for txn in transactions:
                # Check for negative debits/credits (Inconsistency)
                debit = float(txn['debit']) if txn.get('debit') else 0
                credit = float(txn['credit']) if txn.get('credit') else 0
                
                if debit < 0 or credit < 0:
                    issues.append({
                        "issue_type": "INCONSISTENT",
                        "field_name": "Transaction Amount",
                        "description": "Debit or Credit value cannot be negative.",
                        "severity": "HIGH",
                        "detected_value": str(min(debit, credit)),
                        "expected_value": ">= 0"
                    })
                    
                if debit > 0: amounts.append(debit)
                if credit > 0: amounts.append(credit)
                
            # Suspicious metrics (Statistical Anomaly)
            if len(amounts) >= 5:
                checks_performed += 1
                median_amt = statistics.median(amounts)
                if median_amt > 0:
                    for txn in transactions:
                        debit = float(txn['debit']) if txn.get('debit') else 0
                        credit = float(txn['credit']) if txn.get('credit') else 0
                        val = max(debit, credit)
                        # If a transaction is > 10x the median, mark as suspicious
                        if val > (median_amt * 10):
                            issues.append({
                                "issue_type": "SUSPICIOUS",
                                "field_name": "Transaction Amount",
                                "description": "Transaction is substantially outside the observed transaction distribution (>10x median).",
                                "severity": "HIGH",
                                "detected_value": str(val),
                                "expected_value": f"~{median_amt} (Median)"
                            })

    # Tally up types
    missing_count = sum(1 for i in issues if i['issue_type'] == 'MISSING')
    inconsistent_count = sum(1 for i in issues if i['issue_type'] == 'INCONSISTENT')
    suspicious_count = sum(1 for i in issues if i['issue_type'] == 'SUSPICIOUS')
    valid_count = checks_performed - (missing_count + inconsistent_count + suspicious_count)
    if valid_count < 0: valid_count = 0
    
    return {
        "stats": {
            "checked": checks_performed,
            "valid": valid_count,
            "missing": missing_count,
            "inconsistent": inconsistent_count,
            "suspicious": suspicious_count
        },
        "issues": issues
    }
