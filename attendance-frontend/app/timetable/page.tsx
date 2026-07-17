"use client"

import { useState, useEffect } from "react"
import { getUser } from "@/lib/auth"

interface Slot {
  day_of_week: string
  period_no: number
  subject: string
  start_time: string
  end_time: string
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8]

export default function TimetablePage() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const user = getUser()

  useEffect(() => {
    // Fetch section timetable from CR
    const fetchTimetable = async () => {
      try {
        const res = await fetch(`https://nittendance.up.railway.app/timetable/section/A`)
        const data = await res.json()
        if (data.slots) {
          setSlots(data.slots)
        }
      } catch (err) {
        setError("Failed to load timetable")
      } finally {
        setLoading(false)
      }
    }

    fetchTimetable()
  }, [])

  const groupedByDay = slots.reduce((acc, slot) => {
    if (!acc[slot.day_of_week]) acc[slot.day_of_week] = []
    acc[slot.day_of_week].push(slot)
    return acc
  }, {} as Record<string, Slot[]>)

  return (
    <main style={{
      minHeight: "100vh",
      background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "8px" }}>
          Class Timetable
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "32px" }}>
          Your class weekly schedule set by the CR
        </p>

        {loading && (
          <p style={{ color: "#6B6B6B" }}>Loading timetable...</p>
        )}

        {error && (
          <p style={{ color: "#A63D2F" }}>{error}</p>
        )}

        {!loading && !error && slots.length === 0 && (
          <p style={{ color: "#6B6B6B" }}>No timetable has been set yet.</p>
        )}

        {!loading && !error && slots.length > 0 && (
          <div style={{
            background: "#FFFDF8",
            border: "1px solid #E7D8C4",
            boxShadow: "0 8px 20px rgba(31,41,55,0.06)",
            borderRadius: "16px",
            padding: "24px",
            overflowX: "auto"
          }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "14px"
            }}>
              <thead>
                <tr>
                  <th style={{
                    padding: "12px",
                    textAlign: "left",
                    borderBottom: "2px solid #D4CBBA",
                    fontWeight: "700",
                    color: "#3A6EA5"
                  }}>
                    Period
                  </th>
                  {DAYS.map(day => (
                    <th key={day} style={{
                      padding: "12px",
                      textAlign: "center",
                      borderBottom: "2px solid #D4CBBA",
                      fontWeight: "700",
                      color: "#3A6EA5"
                    }}>
                      {day.slice(0, 3)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map(period => (
                  <tr key={period}>
                    <td style={{
                      padding: "12px",
                      fontWeight: "600",
                      borderBottom: "1px solid #E7D8C4",
                      color: "#1C1C1C"
                    }}>
                      P{period}
                    </td>
                    {DAYS.map(day => {
                      const slot = (groupedByDay[day] || []).find(s => s.period_no === period)
                      return (
                        <td key={`${day}-${period}`} style={{
                          padding: "12px",
                          textAlign: "center",
                          borderBottom: "1px solid #E7D8C4",
                          background: slot ? "#F0F8F6" : "#F5F0E8",
                          color: slot ? "#1C1C1C" : "#9B9B9B"
                        }}>
                          {slot ? slot.subject : "-"}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}