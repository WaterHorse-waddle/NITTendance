from fastapi import APIRouter, HTTPException
from database import supabase
from pydantic import BaseModel
from datetime import date, datetime

router = APIRouter(prefix="/attendance", tags=["attendance"])

class MarkAttendanceRequest(BaseModel):
    user_id: str
    date: str
    period_no: int
    subject: str
    status: str  # "present" or "absent"

@router.get("/today/{roll_no}")
def get_today_periods(roll_no: str):
    # Get user
    user = supabase.table("users").select("*").eq("roll_no", roll_no).execute()
    if not user.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_id = user.data[0]["id"]
    
    # Get today's day name
    today = datetime.now().strftime("%A")  # "Monday", "Tuesday" etc
    
    # Get timetable slots for today
    slots = supabase.table("timetable_slots")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("day_of_week", today)\
        .execute()
    
    # Get already marked attendance for today
    today_date = date.today().isoformat()
    marked = supabase.table("attendance_records")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("date", today_date)\
        .execute()
    
    marked_periods = {r["period_no"]: r["status"] for r in marked.data}
    
    # Merge
    result = []
    for slot in slots.data:
        result.append({
            "period_no": slot["period_no"],
            "subject": slot["subject"],
            "status": marked_periods.get(slot["period_no"], "unmarked")
        })
    
    return {"day": today, "date": today_date, "periods": result}

@router.post("/mark")
def mark_attendance(payload: MarkAttendanceRequest):
    user = supabase.table("users").select("id").eq("roll_no", payload.user_id).execute()
    if not user.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_id = user.data[0]["id"]

    # Check if already marked
    existing = supabase.table("attendance_records")\
        .select("*")\
        .eq("user_id", user_id)\
        .eq("date", payload.date)\
        .eq("period_no", payload.period_no)\
        .execute()
    
    if existing.data:
        # Update
        supabase.table("attendance_records")\
            .update({"status": payload.status})\
            .eq("id", existing.data[0]["id"])\
            .execute()
    else:
        # Insert
        supabase.table("attendance_records").insert({
            "user_id": user_id,
            "date": payload.date,
            "period_no": payload.period_no,
            "subject": payload.subject,
            "status": payload.status
        }).execute()
    
    return {"status": "marked", "period_no": payload.period_no, "status_set": payload.status}

@router.get("/summary/{roll_no}")
def get_summary(roll_no: str):
    user = supabase.table("users").select("*").eq("roll_no", roll_no).execute()
    if not user.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_id = user.data[0]["id"]

    # Get all attendance records
    records = supabase.table("attendance_records")\
        .select("*")\
        .eq("user_id", user_id)\
        .execute()
    
    if not records.data:
        return {"overall_percent": 0, "total_held": 0, "total_present": 0, "can_miss": 0, "subjects": []}

    # Get working days from academic calendar
    from datetime import date
    today = date.today().isoformat()
    
    working_days = supabase.table("academic_calendar")\
        .select("date")\
        .eq("type", "working")\
        .lte("date", today)\
        .execute()
    
    working_day_set = {r["date"] for r in working_days.data}

    # Filter records to only working days
    filtered_records = [r for r in records.data if r["date"] in working_day_set] if working_days.data else records.data

    # Group by subject
    subject_stats = {}
    for record in filtered_records:
        subject = record["subject"]
        if subject not in subject_stats:
            subject_stats[subject] = {"held": 0, "present": 0}
        subject_stats[subject]["held"] += 1
        if record["status"] == "present":
            subject_stats[subject]["present"] += 1

    subjects = []
    total_held = 0
    total_present = 0

    for subject, stats in subject_stats.items():
        held = stats["held"]
        present = stats["present"]
        percent = round((present / held) * 100, 1) if held > 0 else 0
        total_held += held
        total_present += present

        if percent >= 75:
            status = "Safe"
        elif percent >= 65:
            status = "At Risk"
        else:
            status = "Defaulter"

        subjects.append({
            "subject": subject,
            "held": held,
            "present": present,
            "percent": percent,
            "status": status
        })

    overall = round((total_present / total_held) * 100, 1) if total_held > 0 else 0
    can_miss = max(0, total_present - int(0.75 * total_held))

    return {
        "overall_percent": overall,
        "total_held": total_held,
        "total_present": total_present,
        "can_miss": can_miss,
        "subjects": subjects
    }
@router.get("/announcements/{roll_no}")
def get_announcements(roll_no: str):
    user = supabase.table("users").select("*").eq("roll_no", roll_no).execute()
    if not user.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    section = user.data[0]["section"]
    
    announcements = supabase.table("announcements")\
        .select("*")\
        .eq("section", section)\
        .order("created_at", desc=True)\
        .limit(5)\
        .execute()
    
    return {"announcements": announcements.data}