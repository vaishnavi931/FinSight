import re
from datetime import datetime

def normalize_currency(value_str: str) -> str:
    """Removes currency symbols and commas, returns standardized string."""
    if not value_str: return None
    # Remove $ ₹ £ €, commas, etc.
    cleaned = re.sub(r'[^\d.-]', '', value_str)
    
    # Handle cases where OCR misrecognizes commas (thousands separators) as periods
    if cleaned.count('.') > 1:
        parts = cleaned.split('.')
        cleaned = "".join(parts[:-1]) + "." + parts[-1]
        
    try:
        return str(float(cleaned))
    except ValueError:
        return value_str

def normalize_date(date_str: str) -> str:
    """Attempts to parse and normalize date strings to YYYY-MM-DD."""
    if not date_str: return None
    # Simplified date normalizer for MVP
    # This can be expanded significantly
    import dateutil.parser
    try:
        parsed = dateutil.parser.parse(date_str, fuzzy=True)
        return parsed.strftime("%Y-%m-%d")
    except Exception:
        return date_str

def normalize_account_number(acc_str: str) -> str:
    """Extracts only alphanumeric characters."""
    if not acc_str: return None
    return re.sub(r'[\W_]+', '', acc_str)
