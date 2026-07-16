"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { saveUser, getUser } from "@/lib/auth"

interface Student {
  roll_no: string
  name: string
  section: string
  total_held: number
  total_present: number
  percent: number
  status: string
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

// Calculate time slot based on period number
function getTimeSlot(period: number): { start: string; end: string } {
  // 8:30 AM start, 50 min classes, 20 min break after 2nd, 1 hour lunch after 5th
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

function CRDashboard() {
  const params = useSearchParams()
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>([])
  const [user, setUser] = useState({ roll_no: "", name: "", batch: "" })
  const [loading, setLoading] = useState(true)
  const [timetable, setTimetable] = useState<Record<string, TimetableSlot[]>>({})
  const [showTimetableForm, setShowTimetableForm] = useState(false)
  const [savingTimetable, setSavingTimetable] = useState(false)
  const section = "A"

  useEffect(() => {
    const roll = params.get("roll")
    const name = params.get("name")
    const batch = params.get("batch")
    if (roll && name) {
      saveUser(roll, name, batch || "")
      router.replace("/cr")
    }
    setUser(getUser())
  }, [])

  useEffect(() => {
    fetch(`https://nittendance.up.railway.app/cr/section/${section}`)
      .then((res) => res.json())
      .then((data) => {
        setStudents(data.students || [])
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    // Load existing timetable
    fetch(`https://nittendance.up.railway.app/timetable/section/${section}`)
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
  }, [])

  const handleSubjectChange = (day: string, period: number, value: string) => {
    const existing = timetable[day] || []
    const slotIndex = existing.findIndex(s => s.period_no === period)
    const timeSlot = getTimeSlot(period)

    if (slotIndex >= 0) {
      existing[slotIndex].subject = value
    } else if (value) {
      existing.push({
        day_of_week: day,
        period_no: period,
        subject: value,
        start_time: timeSlot.start,
        end_time: timeSlot.end
      })
    }

    setTimetable({ ...timetable, [day]: existing })
  }

  const handleSaveTimetable = async () => {
    setSavingTimetable(true)
    const allSlots = Object.values(timetable).flat().filter(s => s.subject.trim())

    try {
      const res = await fetch("https://nittendance.up.railway.app/cr/timetable/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, slots: allSlots })
      })
      if (res.ok) {
        alert("Timetable saved successfully!")
        setShowTimetableForm(false)
      } else {
        alert("Failed to save timetable")
      }
    } catch (err) {
      alert("Error saving timetable")
    } finally {
      setSavingTimetable(false)
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>

        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "4px" }}>
          CR Dashboard
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "32px" }}>
          Section {section} — {user.roll_no}
        </p>

        {/* Summary cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
          marginBottom: "32px"
        }}>
          {[
            { label: "Total Students", value: students.length },
            { label: "Safe", value: students.filter(s => s.status === "Safe").length },
            { label: "At Risk", value: students.filter(s => s.status === "At Risk").length },
            { label: "Defaulters", value: students.filter(s => s.status === "Defaulter").length },
          ].map((card) => (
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
              <p style={{ fontSize: "32px", fontWeight: "700", color: "#5E7A61", margin: 0 }}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Timetable Section */}
        {!showTimetableForm ? (
          <div style={{ background: "#FFFDF8", border: "1px solid #E7D8C4", boxShadow: "0 8px 20px rgba(31,41,55,0.06)", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", margin: 0 }}>
                Weekly Timetable
              </p>
              <button
                onClick={() => setShowTimetableForm(true)}
                style={{
                  padding: "8px 16px",
                  background: "#3A6EA5",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "13px"
                }}
              >
                Edit Timetable
              </button>
            </div>
            {Object.keys(timetable).length > 0 ? (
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
            ) : (
              <p style={{ color: "#6B6B6B", padding: "8px" }}>No timetable set yet. Click "Edit Timetable" to add one.</p>
            )}
          </div>
        ) : (
          <div style={{ background: "#FFFDF8", border: "1px solid #E7D8C4", boxShadow: "0 8px 20px rgba(31,41,55,0.06)", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
            <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "16px" }}>
              Edit Timetable
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "16px" }}>
              {DAYS.map(day => (
                <div key={day} style={{ border: "1px solid #D4CBBA", borderRadius: "12px", padding: "16px" }}>
                  <p style={{ fontSize: "13px", fontWeight: "600", color: "#1C1C1C", marginBottom: "12px" }}>{day}</p>
                  {PERIODS.map(p => {
                    const slot = (timetable[day] || []).find(s => s.period_no === p)
                    const timeSlot = getTimeSlot(p)
                    return (
                      <div key={p} style={{ marginBottom: "12px" }}>
                        <label style={{ display: "block", fontSize: "12px", color: "#6B6B6B", marginBottom: "4px" }}>
                          P{p} ({timeSlot.start}-{timeSlot.end})
                        </label>
                        <input
                          type="text"
                          placeholder="Subject"
                          value={slot?.subject || ""}
                          onChange={(e) => handleSubjectChange(day, p, e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px",
                            border: "1px solid #D4CBBA",
                            borderRadius: "6px",
                            fontSize: "13px",
                            boxSizing: "border-box"
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={handleSaveTimetable}
                disabled={savingTimetable}
                style={{
                  padding: "10px 20px",
                  background: "#4A7C59",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "13px"
                }}
              >
                {savingTimetable ? "Saving..." : "Save Timetable"}
              </button>
              <button
                onClick={() => setShowTimetableForm(false)}
                style={{
                  padding: "10px 20px",
                  background: "#B5A088",
                  color: "#1C1C1C",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "13px"
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Student table */}
        <div style={{ background: "#FFFDF8", border: "1px solid #E7D8C4", boxShadow: "0 8px 20px rgba(31,41,55,0.06)", borderRadius: "16px", padding: "24px", marginBottom: "32px" }}>
          <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "16px" }}>
            Section Students
          </p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "120px 1fr 80px 80px 80px",
            gap: "12px",
            padding: "8px 14px",
            marginBottom: "8px"
          }}>
            {["Roll No", "Name", "Present/Held", "%", "Status"].map((h) => (
              <span key={h} style={{ fontSize: "12px", fontWeight: "600", color: "#6B6B6B" }}>{h}</span>
            ))}
          </div>

          {loading ? (
            <p style={{ color: "#6B6B6B", padding: "14px" }}>Loading students...</p>
          ) : students.length === 0 ? (
            <p style={{ color: "#6B6B6B", padding: "14px" }}>No students found in section {section}</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {students.map((student) => (
                <div key={student.roll_no} style={{
                  display: "grid",
                  gridTemplateColumns: "120px 1fr 80px 80px 80px",
                  gap: "12px",
                  alignItems: "center",
                  padding: "10px 14px",
                  background: "#F5F0E8",
                  borderRadius: "8px"
                }}>
                  <span style={{ fontSize: "13px", color: "#6B6B6B" }}>{student.roll_no}</span>
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1C" }}>{student.name}</span>
                  <span style={{ fontSize: "13px", color: "#6B6B6B", textAlign: "center" }}>
                    {student.total_present}/{student.total_held}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: "#1C1C1C", textAlign: "center" }}>
                    {student.percent}%
                  </span>
                  <span style={{
                    fontSize: "12px",
                    fontWeight: "600",
                    padding: "4px 8px",
                    borderRadius: "6px",
                    textAlign: "center",
                    background: student.status === "Safe" ? "#4A7C59" : student.status === "At Risk" ? "#C17B2F" : "#A63D2F",
                    color: "white"
                  }}>
                    {student.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <a href="/cr/absentees" style={{
            padding: "12px 24px",
            background: "#2C2C2C",
            color: "white",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px"
          }}>
            Mark Absentees
          </a>
          <a href="/cr/classlist" style={{
            padding: "12px 24px",
            background: "#B5A088",
            color: "#1C1C1C",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "14px"
          }}>
            Upload Class List
          </a>
        </div>

      </div>
    </main>
  )
}

export default function CRPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CRDashboard />
    </Suspense>
  )
}