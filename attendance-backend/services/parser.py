import pdfplumber

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
SKIP_SLOTS = {"BREAK", "LUNCH", "BREAK", "Extra", "slot", "X", "G", "M", "", "LUNCH\nBREAK"}

def parse_timetable(file_path: str):
    with pdfplumber.open(file_path) as pdf:
        page = pdf.pages[0]
        
        # Extract all words with their positions
        words = page.extract_words()
        
        print("EXTRACTED WORDS SAMPLE:", words[:30])
        
        # Extract full text
        text = page.extract_text()
        print("FULL TEXT:\n", text)
        
        return []