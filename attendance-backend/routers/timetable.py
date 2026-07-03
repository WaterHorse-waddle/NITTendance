from fastapi import APIRouter, UploadFile, File, HTTPException
from services.parser import parse_timetable
from database import supabase
from pydantic import BaseModel
from typing import List
import shutil
import os

router = APIRouter(prefix="/timetable", tags=["timetable"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class TimetableSlot(BaseModel):
    day_of_week: str
    period_no: int
    subject: str
    start_time: str = "TBD"

class SaveTimetableRequest(BaseModel):
    user_id: str
    slots: List[TimetableSlot]

@router.post("/upload")
async def upload_timetable(file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    print("FILE SAVED AT:", file_path)
    print("FILE EXISTS:", os.path.exists(file_path))

    try:
        slots = parse_timetable(file_path)
        print("SLOTS PARSED:", len(slots) if slots else "None/Empty")
        return {"status": "parsed", "slots": slots}
    except Exception as e:
        print("PARSE ERROR:", str(e))
        raise HTTPException(status_code=400, detail=f"Failed to parse: {str(e)}")

@router.post("/save")
async def save_timetable(payload: SaveTimetableRequest):
    # Get actual UUID for this roll number
    user = supabase.table("users").select("id").eq("roll_no", payload.user_id).execute()
    if not user.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_id = user.data[0]["id"]

    # Delete old slots for this user
    supabase.table("timetable_slots").delete().eq("user_id", user_id).execute()

    # Insert new slots
    rows = [
        {
            "user_id": user_id,
            "day_of_week": slot.day_of_week,
            "period_no": slot.period_no,
            "subject": slot.subject,
            "start_time": slot.start_time
        }
        for slot in payload.slots
    ]
    
    if rows:
        supabase.table("timetable_slots").insert(rows).execute()
    
    return {"status": "saved", "count": len(rows)}