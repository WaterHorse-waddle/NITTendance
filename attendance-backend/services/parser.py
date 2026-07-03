import pdfplumber
import re

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

def parse_timetable(file_path: str):
    with pdfplumber.open(file_path) as pdf:
        page = pdf.pages[0]
        tables = page.extract_tables()
        
        print("NUMBER OF TABLES FOUND:", len(tables))
        
        if len(tables) < 2:
            raise ValueError("Expected 2 tables (schedule grid + subject mapping)")
        
        schedule_table = tables[0]
        subject_table = tables[1]

        slot_to_subject = {}
        for row in subject_table:
            if not row or len(row) < 4:
                continue
            code = row[0]
            slot = row[3]
            if code and slot and slot.strip() not in ("", "Slot", None):
                slot_clean = slot.strip()
                if slot_clean and slot_clean != "See table":
                    code_clean = code.replace("\n", " ").strip()
                    slot_to_subject[slot_clean] = code_clean

        print("SLOT MAPPING:", slot_to_subject)

        period_headers = schedule_table[0]
        period_numbers = [h for h in period_headers if h not in (None, '', 'Day')]
        
        print("PERIOD NUMBERS:", period_numbers)

        timetable_slots = []
        current_day = None

        for row in schedule_table:
            if not row:
                continue
            first_cell = row[0]
            if first_cell in DAYS:
                current_day = first_cell
                period_idx = 0
                for cell in row[1:]:
                    if cell and cell.strip() and period_idx < len(period_numbers):
                        raw = cell.strip()
                        slot_letter = raw.split("\n")[0].strip()
                        subject_name = slot_to_subject.get(slot_letter, slot_letter)
                        
                        timetable_slots.append({
                            "day_of_week": current_day,
                            "period_no": int(period_numbers[period_idx]) if period_numbers[period_idx].isdigit() else period_idx + 1,
                            "subject": subject_name,
                            "start_time": "TBD"
                        })
                    period_idx += 1

        print("TOTAL SLOTS BUILT:", len(timetable_slots))

        day_order = {day: idx for idx, day in enumerate(DAYS)}
        timetable_slots.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_no"]))

        return timetable_slots