import pdfplumber

with pdfplumber.open("timetable.pdf") as pdf:
    for page_num, page in enumerate(pdf.pages):
        tables = page.extract_tables()
        print(f"\n=== PAGE {page_num + 1} — {len(tables)} tables found ===")
        for t_idx, table in enumerate(tables):
            print(f"\n--- Table {t_idx} ---")
            for row in table:
                print(row)