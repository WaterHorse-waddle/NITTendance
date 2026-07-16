"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { saveUser, getUser } from "@/lib/auth"

interface Subject {
  subject: string
  held: number
  present: number
  percent: number
  status: string
}

interface Summary {
  overall_percent: number
  total_held: number
  total_present: number
  can_miss: number
  subjects: Subject[]
}

interface TimetableSlot {
  day_of_week: string
  period_no: number
  subject: string
  start_time: string
  end_time: string
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8]

function getTimeSlot(period: number): { start: string; end: string } {
  const baseTime = 8 * 60 + 30 // 8:30 in minutes
  const classDuration = 50
  const breakDuration = 20
  const lunchDuration = 60

  let start = baseTime
  if (period <= 2) {
    start = baseTime + (period - 1) * classDuration
  } else if (period <= 5) {
    start = baseTime + 2 * classDuration + breakDuration + (period - 3) * classDuration
  } else {
    start = baseTime + 2 * classDuration + breakDuration + 3 * classDuration + lunchDuration + (period - 6) * classDuration
  }

  const end = start + classDuration

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return `${h}:${m.toString().padStart(2, "0")}`
  }

  return { start: formatTime(start), end: formatTime(end) }
}

function StudentDashboard() {
  const params = useSearchParams()
  const router = useRouter()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [user, setUser] = useState({ roll_no: "", name: "", batch: "", section: "" })
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [timetable, setTimetable] = useState<Record<string, TimetableSlot[]>>({})


  useEffect(() => {
    const roll = params.get("roll")
    const name = params.get("name")
    const batch = params.get("batch")
    if (roll && name) {
      saveUser(roll, name, batch || "")
      router.replace("/student")
    }
    setUser(getUser())
  }, [])

  useEffect(() => {
    if (user.roll_no) {
      fetch(`https://nittendance.up.railway.app/attendance/summary/${user.roll_no}`)
        .then((res) => res.json())
        .then((data) => setSummary(data))

      fetch(`https://nittendance.up.railway.app/attendance/announcements/${user.roll_no}`)
        .then((res) => res.json())
        .then((data) => setAnnouncements(data.announcements || []))
    }
  }, [user.roll_no])

  useEffect(() => {
    // Load timetable for student's section
    if (user.section) {
      fetch(`https://nittendance.up.railway.app/timetable/section/${user.section}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.slots && data.slots.length > 0) {
            const grouped = DAYS.reduce((acc, day) => {
              acc[day] = data.slots.filter((s: TimetableSlot) => s.day_of_week === day)
              return acc
            }, {} as Record<string, TimetableSlot[]>)
            setTimetable(grouped)
          }
        })
    }
  }, [user.section])

  const statCards = [
    { label: "Overall %", value: summary ? `${summary.overall_percent}%` : "–", color: summary && summary.overall_percent < 75 ? "#A63D2F" : "#1C1C1C" },
    { label: "Classes Attended", value: summary ? summary.total_present : "–", color: "#4A7C59" },
    { label: "Classes Held", value: summary ? summary.total_held : "–", color: "#1C1C1C" },
    { label: "Can Miss", value: summary ? summary.can_miss : "–", color: "#A63D2F" }
  ]

  return (
    <main style={{
      minHeight: "100vh",
      background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"    }}>
<div
  style={{
    maxWidth: "1300px",
    width: "100%",
    margin: "0 auto",
  }}
>        {/* Welcome */}
        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "4px" }}>
          Welcome, {user.name} 
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "32px" }}>
          {user.roll_no} · {user.batch}
        </p>

        {/* Warning banner */}
        {summary && summary.overall_percent < 75 && summary.total_held > 0 && (
          <div style={{
background: "#B45A4D",            color: "white",
            padding: "14px 20px",
            borderRadius: "12px",
            marginBottom: "24px",
            fontWeight: "500",
            fontSize: "14px"
          }}>
            Your attendance is below 75%. You need to attend more classes to avoid detainment.
          </div>
        )}

        {/* Stat cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
          marginBottom: "32px"
        }}>
          {statCards.map((card) => (
            <div key={card.label} style={{
              background: "#FFFDF8",
              border: "1px solid #E7D8C4",
              boxShadow: "0 8px 20px rgba(31,41,55,0.06)",
              borderRadius: "16px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }}>
              <p style={{ fontSize: "13px", color: "#6B6B6B", margin: 0 }}>{card.label}</p>
              <p style={{ fontSize: "32px", fontWeight: "700", color: card.color, margin: 0 }}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Timetable */}
        {Object.keys(timetable).length > 0 && (
          <div style={{ background: "#FFFDF8", border: "1px solid #E7D8C4", boxShadow: "0 8px 20px rgba(31,41,55,0.06)", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
            <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "16px" }}>
              Weekly Timetable - Section {user.section}
            </p>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr>
                    <th style={{ padding: "8px", textAlign: "left", borderBottom: "2px solid #D4CBBA" }}>Period</th>
                    {DAYS.map(d => (
                      <th key={d} style={{ padding: "8px", textAlign: "center", borderBottom: "2px solid #D4CBBA" }}>{d.slice(0, 3)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map(p => (
                    <tr key={p}>
                      <td style={{ padding: "8px", fontWeight: "600", borderBottom: "1px solid #E7D8C4" }}>
                        P{p} {getTimeSlot(p).start}-{getTimeSlot(p).end}
                      </td>
                      {DAYS.map(d => {
                        const slot = (timetable[d] || []).find(s => s.period_no === p)
                        return (
                          <td key={d} style={{ padding: "8px", textAlign: "center", borderBottom: "1px solid #E7D8C4", background: slot ? "#F0F8F6" : "#F5F0E8" }}>
                            {slot?.subject || "-"}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subject table with side images */}
        {summary && summary.subjects.length > 0 && (
          <div style={{
            display: "flex",
            alignItems: "stretch",
            gap: "0px",
            marginBottom: "32px",

          }}>
          

            {/* Subject table */}
            <div style={{ background: "#EDE8DC", borderRadius: "16px", padding: "24px", flex: 1 }}>
              <p style={{ fontSize: "15px", fontWeight: "600", color: "#3072e4", marginBottom: "16px" }}>
                Subject-wise Attendance
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {summary.subjects.map((subject) => (
                  <div key={subject.subject} style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 60px 60px 80px 80px",
                    gap: "12px",
                    alignItems: "center",
                    padding: "10px 14px",
                    background: "#F5F0E8",
                    borderRadius: "8px"
                  }}>
                    <span style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1C" }}>
                      {subject.subject}
                    </span>
                    <span style={{ fontSize: "13px", color: "#6B6B6B", textAlign: "center" }}>
                      {subject.present}/{subject.held}
                    </span>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: "#1C1C1C", textAlign: "center" }}>
                      {subject.percent}%
                    </span>
                    <span style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      textAlign: "center",
                      background: subject.status === "Safe" ? "#4A7C59" : subject.status === "Edging" ? "#C17B2F" : "#A63D2F",
                      color: "white"
                    }}>
                      {subject.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

        
          </div>
        )}
      {/* Announcements */}
        {announcements.length > 0 && (
          <div style={{ background: "#EDE8DC", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
            <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "16px" }}>
              Announcements
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {announcements.map((a) => (
                <div key={a.id} style={{
                  background: "#F5F0E8",
                  borderRadius: "10px",
                  padding: "12px 16px",
                  borderLeft: "4px solid #2C2C2C"
                }}>
                  <p style={{ fontSize: "14px", color: "#3694e6", margin: "0 0 4px" }}>{a.message}</p>
                  <p style={{ fontSize: "12px", color: "#6B6B6B", margin: 0 }}>{a.date}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Quick links */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <a href="/attendance/mark" style={{
            padding: "12px 24px",
            background: "#2C2C2C",
            color: "white",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px"
          }}>
             Mark Today's Attendance
          </a>
        </div>

      </div>
    </main>
  )
}

export default function StudentPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <StudentDashboard />
    </Suspense>
  )
}
interface Announcement {
  id: string
  message: string
  date: string
  created_at: string
}