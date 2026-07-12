import pdfplumber
import pytesseract
from pdf2image import convert_from_path
from PIL import Image
import re
import os

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
SKIP_SLOTS = {"G", "M", "X", "BREAK", "LUNCH", "Extra", "slot", ""}

def parse_timetable(file_path: str):
    # Convert PDF to images
    images = convert_from_path(file_path, dpi=300)
    
    full_text = ""
    for img in images:
        text = pytesseract.image_to_string(img)
        full_text += text + "\n"
    
    print("OCR TEXT:\n", full_text[:1000])
    
    # Parse slot->subject mapping
    slot_to_subject = {}
    lines = full_text.split("\n")
    
    for line in lines:
        # Match lines like: MAIR34  Probability...  4  Dr.X  B
        parts = line.strip().split()
        if not parts:
            continue
        code = parts[0]
        if re.match(r'^[A-Z]{4}\d{2}$', code):
            slot = parts[-1].strip()
            if len(slot) == 1 and slot.isalpha():
                slot_to_subject[slot] = code
    
    print("SLOT MAPPING:", slot_to_subject)
    
    # Parse day rows
    timetable_slots = []
    for line in lines:
        parts = line.strip().split()
        if not parts:
            continue
        first = parts[0]
        if first not in DAYS:
            continue
        
        period_no = 1
        for token in parts[1:]:
            token = token.strip()
            if not token or token in SKIP_SLOTS:
                continue
            if len(token) == 1 and token.isalpha() and token not in SKIP_SLOTS:
                subject = slot_to_subject.get(token, token)
                timetable_slots.append({
                    "day_of_week": first,
                    "period_no": period_no,
                    "subject": subject,
                    "start_time": "TBD"
                })
                period_no += 1
    
    print("TOTAL SLOTS:", len(timetable_slots))
    
    day_order = {day: idx for idx, day in enumerate(DAYS)}
    timetable_slots.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_no"]))
    
    return timetable_slots
