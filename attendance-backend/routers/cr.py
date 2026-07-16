from fastapi import APIRouter, HTTPException, UploadFile, File
from database import supabase
from pydantic import BaseModel
from typing import List
from datetime import date
from models import SectionTimetableSlot
import csv
import io

router = APIRouter(prefix="/cr", tags=["cr"])

class AbsenteeRecord(BaseModel):
    roll_no: str
    period_no: int
    subject: str
    date: str

class MarkAbsenteesRequest(BaseModel):
    absentees: List[AbsenteeRecord]
    section: str
    cr_roll_no: str
    announcement: str

@router.get("/section/{section}")
def get_section_students(section: str):
    users = supabase.table("users")\
        .select("*")\
        .eq("section", section)\
        .eq("role", "student")\
        .execute()

    if not users.data:
        return {"students": []}

    result = []
    for user in users.data:
        records = supabase.table("attendance_records")\
            .select("*")\
            .eq("user_id", user["id"])\
            .execute()

        total = len(records.data)
        present = len([r for r in records.data if r["status"] == "present"])
        percent = round((present / total) * 100, 1) if total > 0 else 0

        if percent >= 75:
            status = "Safe"
        elif percent >= 65:
            status = "At Risk"
        else:
            status = "Defaulter"

        result.append({
            "roll_no": user["roll_no"],
            "name": user["name"],
            "section": user["section"],
            "total_held": total,
            "total_present": present,
            "percent": percent,
            "status": status
        })

    return {"students": result}

@router.post("/absentees")
def mark_absentees(payload: MarkAbsenteesRequest):
    # Get CR user
    cr = supabase.table("users").select("id").eq("roll_no", payload.cr_roll_no).execute()
    if not cr.data:
        raise HTTPException(status_code=404, detail="CR not found")

    cr_id = cr.data[0]["id"]

    # Mark each absentee
    for absentee in payload.absentees:
        user = supabase.table("users").select("id").eq("roll_no", absentee.roll_no).execute()
        if not user.data:
            continue

        user_id = user.data[0]["id"]

        existing = supabase.table("attendance_records")\
            .select("*")\
            .eq("user_id", user_id)\
            .eq("date", absentee.date)\
            .eq("period_no", absentee.period_no)\
            .execute()

        if existing.data:
            supabase.table("attendance_records")\
                .update({"status": "absent"})\
                .eq("id", existing.data[0]["id"])\
                .execute()
        else:
            supabase.table("attendance_records").insert({
                "user_id": user_id,
                "date": absentee.date,
                "period_no": absentee.period_no,
                "subject": absentee.subject,
                "status": "absent"
            }).execute()

    # Create announcement
    supabase.table("announcements").insert({
        "cr_id": cr_id,
        "section": payload.section,
        "message": payload.announcement,
        "date": date.today().isoformat()
    }).execute()

    return {"status": "done"}

@router.post("/upload-classlist")
async def upload_classlist(file: UploadFile = File(...)):
    content = await file.read()
    decoded = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))

    updated = 0
    for row in reader:
        roll_no = row.get("roll_no", "").strip()
        section = row.get("section", "").strip()
        if roll_no and section:
            supabase.table("users")\
                .update({"section": section})\
                .eq("roll_no", roll_no)\
                .execute()
            updated += 1

    return {"status": "done", "updated": updated}

class SaveSectionTimetableRequest(BaseModel):
    section: str
    slots: List[SectionTimetableSlot]

@router.post("/timetable/save")
def save_section_timetable(payload: SaveSectionTimetableRequest):
    # Delete old timetable for this section
    supabase.table("section_timetable").delete().eq("section", payload.section).execute()

    # Insert new slots
    rows = [
        {
            "section": payload.section,
            "day_of_week": slot.day_of_week,
            "period_no": slot.period_no,
            "subject": slot.subject,
            "start_time": slot.start_time,
            "end_time": slot.end_time
        }
        for slot in payload.slots
    ]
    
    if rows:
        supabase.table("section_timetable").insert(rows).execute()
    
    return {"status": "saved", "count": len(rows)}

@router.get("/timetable/section/{section}")
def get_section_timetable(section: str):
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
