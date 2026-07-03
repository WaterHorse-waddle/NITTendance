import sys
from services.parser import parse_timetable

filename = sys.argv[1] if len(sys.argv) > 1 else "timetable.pdf"

result = parse_timetable(filename)
for slot in result:
    print(slot)