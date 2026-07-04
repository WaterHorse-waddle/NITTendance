from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import supabase
from routers import auth, timetable, attendance, cr, calendar

app = FastAPI(title="NITTendance API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://nittendance.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(timetable.router)
app.include_router(attendance.router)
app.include_router(cr.router)
app.include_router(calendar.router)

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "version": "339d55a"
    }

@app.get("/test-db")
def test_db():
    try:
        result = supabase.table("users").select("*").execute()
        return {"status": "connected", "data": result.data}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    