from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from database import supabase
from pydantic import BaseModel
from typing import List
from datetime import date
from models import SectionTimetableSlot
from services.authz import ensure_role, ensure_section_access, get_current_user, resolve_accessible_user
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
def get_section_students(section: str, current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"cr", "faculty", "admin"})
    ensure_section_access(current_user, section)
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
def mark_absentees(payload: MarkAbsenteesRequest, current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"cr", "faculty", "admin"})
    ensure_section_access(current_user, payload.section)
    if payload.cr_roll_no != current_user.get("roll_no"):
        raise HTTPException(status_code=403, detail="Forbidden")

    cr_id = current_user["id"]

    # Mark each absentee
    for absentee in payload.absentees:
        user = resolve_accessible_user(absentee.roll_no, current_user, allow_section_scope=True)
        user_id = user["id"]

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
async def upload_classlist(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"cr", "faculty", "admin"})
    content = await file.read()
    decoded = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))

    updated = 0
    for row in reader:
        roll_no = row.get("roll_no", "").strip()
        section = row.get("section", "").strip()
        if roll_no and section:
            ensure_section_access(current_user, section)
            resolve_accessible_user(roll_no, current_user, allow_section_scope=True)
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
def save_section_timetable(payload: SaveSectionTimetableRequest, current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"cr", "faculty", "admin"})
    ensure_section_access(current_user, payload.section)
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
def get_section_timetable(section: str, current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"cr", "faculty", "admin"})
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
