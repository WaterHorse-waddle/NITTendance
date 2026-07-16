from pydantic import BaseModel
from typing import Optional
from datetime import date

class User(BaseModel):
    roll_no: str
    name: str
    section: str
    role: str
    dauth_id: Optional[str] = None

class AttendanceRecord(BaseModel):
    user_id: str
    date: date
    period_no: int
    subject: str
    status: str

class Announcement(BaseModel):
    cr_id: str
    section: str
    message: str

class SectionTimetableSlot(BaseModel):
    day_of_week: str
    period_no: int
    subject: str
    start_time: str
    end_time: str
