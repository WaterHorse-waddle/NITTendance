import pdfplumber

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
SKIP_CELLS = ["BREAK", "LUNCH BREAK", "LUNCH\nBREAK", "Extra\nslot", "Extra slot", "", None, "X", "G", "M", "G\n", "M\n"]
def parse_timetable(file_path: str):
    with pdfplumber.open(file_path) as pdf:
        page = pdf.pages[0]
        tables = page.extract_tables()

        print(f"NUMBER OF TABLES FOUND: {len(tables)}")

        if len(tables) < 2:
            raise ValueError("Expected 2 tables")

        schedule_table = tables[0]
        subject_table = tables[1]

        print("SCHEDULE TABLE:")
        for row in schedule_table:
            print(row)

        print("SUBJECT TABLE:")
        for row in subject_table:
            print(row)

        # Build slot -> subject code mapping
        # Subject table format: Code | Course Title | Credits | Faculty | Slot
        slot_to_subject = {}
        for row in subject_table:
            if not row or len(row) < 4:
                continue
            code = row[0]
            # Slot is the last column
            slot = row[-1]
            if code and slot and str(slot).strip() not in ("", "Slot", "None", None):
                slot_clean = str(slot).strip()
                code_clean = str(code).strip()
                if slot_clean and code_clean and slot_clean not in ("Slot", "Code"):
                    slot_to_subject[slot_clean] = code_clean

        print("SLOT MAPPING:", slot_to_subject)

        # Find period numbers row — first row with numbers
        period_row = None
        for row in schedule_table:
            if row and any(str(cell).strip().isdigit() for cell in row if cell):
                period_row = row
                break

        print("PERIOD ROW:", period_row)

        # Build period index -> period number mapping
        # Skip None, "Day", "BREAK", "LUNCH BREAK" cells
        period_map = {}
        if period_row:
            for idx, cell in enumerate(period_row):
                if cell and str(cell).strip().isdigit():
                    period_map[idx] = int(str(cell).strip())

        print("PERIOD MAP:", period_map)

        # Parse day rows
        timetable_slots = []
        for row in schedule_table:
            if not row or not row[0]:
                continue
            first = str(row[0]).strip()
            if first not in DAYS:
                continue

            current_day = first
            for col_idx, cell in enumerate(row[1:], start=1):
                if col_idx not in period_map:
                    continue
                if not cell or str(cell).strip() in SKIP_CELLS:
                    continue

                slot_letter = str(cell).strip().split("\n")[0].strip()
                if not slot_letter or slot_letter in SKIP_CELLS:
                    continue

                subject = slot_to_subject.get(slot_letter, slot_letter)
                period_no = period_map[col_idx]

                timetable_slots.append({
                    "day_of_week": current_day,
                    "period_no": period_no,
                    "subject": subject,
                    "start_time": "TBD"
                })

        print("TOTAL SLOTS:", len(timetable_slots))

        # Sort by day order then period
        day_order = {day: idx for idx, day in enumerate(DAYS)}
        timetable_slots.sort(key=lambda x: (day_order.get(x["day_of_week"], 99), x["period_no"]))

        return timetable_slots