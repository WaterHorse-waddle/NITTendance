from fastapi import APIRouter, Depends
from database import supabase
from pydantic import BaseModel
from typing import List
from services.authz import ensure_section_access, get_current_user

router = APIRouter(prefix="/timetable", tags=["timetable"])

class TimetableSlot(BaseModel):
    day_of_week: str
    period_no: int
    subject: str
    start_time: str
    end_time: str

@router.get("/section/{section}")
def get_section_timetable(section: str, current_user: dict = Depends(get_current_user)):
    """Get the timetable for a section (set by CR)"""
    ensure_section_access(current_user, section)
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