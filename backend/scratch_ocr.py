import re
text = "2024-04-01 to 2024-05-31"
match = re.search(r'(\d{4}[-./]\d{2}[-./]\d{2}[\s]*to[\s]*\d{4}[-./]\d{2}[-./]\d{2})', text, re.I)
print(match)
