from fastapi import APIRouter
from database import supabase
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/timetable", tags=["timetable"])

class TimetableSlot(BaseModel):
    day_of_week: str
    period_no: int
    subject: str
    start_time: str
    end_time: str

@router.get("/section/{section}")
def get_section_timetable(section: str):
    """Get the timetable for a section (set by CR)"""
    slots = supabase.table("section_timetable")\
        .select("*")\
        .eq("section", section)\
        .order("period_no", desc=False)\
        .execute()

    if not slots.data:
        return {"slots": []}

    result = [
        {
            "day_of_week": s["day_of_week"],
            "period_no": s["period_no"],
            "subject": s["subject"],
            "start_time": s["start_time"],
            "end_time": s["end_time"]
        }
        for s in slots.data
    ]

    return {"slots": result}