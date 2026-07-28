from fastapi import APIRouter, Depends, UploadFile, File
from database import supabase
import csv
import io
import os
from services.authz import ensure_role, get_current_user

router = APIRouter(prefix="/calendar", tags=["calendar"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload")
async def upload_calendar(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    ensure_role(current_user, {"admin"})
    content = await file.read()
    decoded = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))

    processed = 0
    for row in reader:
        date = row.get("date", "").strip()
        type_ = row.get("type", "working").strip()
        label = row.get("label", "").strip()

        if not date:
            continue

        existing = supabase.table("academic_calendar")\
            .select("id").eq("date", date).execute()

        if existing.data:
            supabase.table("academic_calendar")\
                .update({"type": type_, "label": label})\
                .eq("date", date).execute()
        else:
            supabase.table("academic_calendar")\
                .insert({"date": date, "type": type_, "label": label})\
                .execute()

        processed += 1

    return {"status": "done", "processed": processed}

@router.get("/")
def get_calendar(current_user: dict = Depends(get_current_user)):
    result = supabase.table("academic_calendar")\
        .select("*").order("date").execute()
    return {"calendar": result.data}

@router.get("/working-days")
def get_working_days(current_user: dict = Depends(get_current_user)):
    from datetime import date
    today = date.today().isoformat()
    result = supabase.table("academic_calendar")\
        .select("*").eq("type", "working").lte("date", today).execute()
    return {"working_days": len(result.data), "dates": result.data}