"use client"

import { useState, useEffect } from "react"
import { getUser } from "@/lib/auth"

interface Period {
  period_no: number
  subject: string
  status: string
}

interface TodayData {
  day: string
  date: string
  periods: Period[]
}

export default function MarkAttendancePage() {
  const [todayData, setTodayData] = useState<TodayData | null>(null)
  const [statuses, setStatuses] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<number | null>(null)

  const { roll_no } = getUser()

  useEffect(() => {
    fetch(`https://nittendance.up.railway.app/attendance/today/${roll_no}`)
      .then((res) => res.json())
      .then((data) => {
        setTodayData(data)
        const initial: Record<number, string> = {}
        data.periods.forEach((p: Period) => {
          initial[p.period_no] = p.status
        })
        setStatuses(initial)
        setLoading(false)
      })
  }, [])

  const markPeriod = async (period_no: number, subject: string, status: string) => {
    setSaving(period_no)
    setStatuses((prev) => ({ ...prev, [period_no]: status }))

    await fetch("https://nittendance.up.railway.app/attendance/mark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: roll_no,
        date: todayData?.date,
        period_no,
        subject,
        status
      })
    })

    setSaving(null)
  }

  if (loading) {
    return (
      <main style={{
        minHeight: "100vh",
        background: "#F4E7D3",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Manrope, sans-serif"
      }}>
        <p style={{ fontSize: "16px", color: "#6B6B6B" }}>Loading today's periods...</p>
      </main>
    )
  }

  if (!todayData || todayData.periods.length === 0) {
    return (
      <main style={{
        minHeight: "100vh",
        background: "#F4E7D3",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "12px",
        fontFamily: "Manrope, sans-serif"
      }}>
        <p style={{ fontSize: "24px", fontWeight: "700", color: "#3A6EA5" }}>No classes today! Lessgoo!! 🎉</p>
        <p style={{ fontSize: "14px", color: "#6B6B6B" }}>Enjoy your day off!</p>
        <a href="/student" style={{
          marginTop: "16px",
          padding: "12px 24px",
          background: "#2C2C2C",
          color: "white",
          borderRadius: "10px",
          textDecoration: "none",
          fontWeight: "600",
          fontSize: "14px"
        }}>
          Back to Dashboard
        </a>
      </main>
    )
  }

  const markedCount = Object.values(statuses).filter(s => s !== "unmarked").length
  const totalCount = todayData.periods.length

  return (
    <main style={{
      minHeight: "100vh",
      background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "700px", margin: "0 auto" }}>

        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "4px" }}>
          Mark Attendance
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "8px" }}>
          {todayData.day} — {todayData.date}
        </p>
        <p style={{ fontSize: "13px", color: "#6B6B6B", marginBottom: "32px" }}>
          {markedCount} of {totalCount} periods marked
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
          {todayData.periods.map((period) => {
            const status = statuses[period.period_no] || "unmarked"
            const isPresent = status === "present"
            const isAbsent = status === "absent"
            const isSaving = saving === period.period_no

            return (
              <div
                key={period.period_no}
                style={{
                  background: "#FFFDF8",
                  border: "1px solid #E7D8C4",
                  boxShadow: "0 8px 20px rgba(31,41,55,0.06)",
                  borderRadius: "16px",
                  padding: "20px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px"
                }}
              >
                <div>
                  <p style={{ fontSize: "12px", color: "#6B6B6B", margin: "0 0 4px", fontWeight: "600", letterSpacing: "0.05em" }}>
                    PERIOD {period.period_no}
                  </p>
                  <p style={{ fontSize: "18px", fontWeight: "700", color: "#1C1C1C", margin: 0 }}>
                    {period.subject}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => markPeriod(period.period_no, period.subject, "present")}
                    disabled={isSaving}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "10px",
                      border: isPresent ? "none" : "1px solid #E7D8C4",
                      background: isPresent ? "#4A7C59" : "#F5F0E8",
                      color: isPresent ? "white" : "#1C1C1C",
                      fontWeight: "600",
                      fontSize: "14px",
                      cursor: "pointer",
                      transition: "all 0.15s"
                    }}
                  >
                    {isSaving ? "..." : "Present :("}
                  </button>
                  <button
                    onClick={() => markPeriod(period.period_no, period.subject, "absent")}
                    disabled={isSaving}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "10px",
                      border: isAbsent ? "none" : "1px solid #E7D8C4",
                      background: isAbsent ? "#B45A4D" : "#F5F0E8",
                      color: isAbsent ? "white" : "#1C1C1C",
                      fontWeight: "600",
                      fontSize: "14px",
                      cursor: "pointer",
                      transition: "all 0.15s"
                    }}
                  >
                    Absent 
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        
          <a href="/student"
          style={{
            display: "block",
            textAlign: "center",
            padding: "14px",
            background: "#2C2C2C",
            color: "white",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "15px"
          }}
        >
          Back to Dashboard
        </a>
      </div>
    </main>
  )
}