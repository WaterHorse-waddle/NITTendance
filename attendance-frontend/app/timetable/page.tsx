"use client"

import { useState } from "react"
import { getUser } from "@/lib/auth"

interface Slot {
  day_of_week: string
  period_no: number
  subject: string
  start_time: string
}

export default function TimetablePage() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [fileName, setFileName] = useState("")
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleFileUpload = async (file: File) => {
    setFileName(file.name)
    setLoading(true)
    setSaved(false)
    const formData = new FormData()
    formData.append("file", file)
    try {
      const res = await fetch("https://nittendance.up.railway.app/timetable/upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      setSlots(data.slots || [])
    } catch (err) {
      alert("Failed to parse timetable")
    } finally {
      setLoading(false)
    }
  }

  const updateSubject = (index: number, value: string) => {
    const updated = [...slots]
    updated[index].subject = value
    setSlots(updated)
  }

  const handleSave = async () => {
    const { roll_no } = getUser()
    const res = await fetch("https://nittendance.up.railway.app/timetable/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: roll_no, slots }),
    })
    if (res.ok) setSaved(true)
  }

  const groupedByDay = slots.reduce((acc, slot, index) => {
    if (!acc[slot.day_of_week]) acc[slot.day_of_week] = []
    acc[slot.day_of_week].push({ ...slot, originalIndex: index })
    return acc
  }, {} as Record<string, (Slot & { originalIndex: number })[]>)

  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  const orderedDays = dayOrder.filter((day) => groupedByDay[day])

  return (
    <main style={{
      minHeight: "100vh",
      background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "40px",
          alignItems: "center",
          marginBottom: "24px"
        }}>
          <div style={{ flex: "1 1 420px", minWidth: "320px" }}>
            <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "8px" }}>
              Upload Your Timetable
            </h1>
            <p style={{ color: "#3D3D3D", marginBottom: "32px" }}>
              Upload your weekly timetable PDF. You can re-upload anytime.
            </p>

            <label
              htmlFor="file-upload"
              style={{
                display: "block",
                border: "2px dashed #D4CBBA",
                borderRadius: "16px",
                padding: "40px",
                textAlign: "center",
                cursor: "pointer",
                background: "#FFFDF8"
              }}
            >
              <p style={{ fontSize: "16px", fontWeight: "600", color: "#1C1C1C", marginBottom: "4px" }}>
                {fileName ? `${fileName}` : "Click to upload PDF"}
              </p>
              <p style={{ fontSize: "13px", color: "#6B6B6B" }}>
                or drag and drop your timetable here
              </p>
              <input
                id="file-upload"
                type="file"
                accept=".pdf"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileUpload(file)
                }}
              />
            </label>

            {loading && (
              <p style={{ color: "#6B6B6B", marginTop: "16px" }}>Parsing timetable...</p>
            )}
          </div>

          {slots.length === 0 && !loading && (
            <div style={{
              flex: "1 1 280px",
              minWidth: "220px",
              display: "flex",
              justifyContent: "center"
            }}>
              <img
                src="/attendance.png"
                alt="Student uploading timetable"
                style={{ maxWidth: "280px", width: "100%", height: "auto" }}
              />
            </div>
          )}
        </div>

        {slots.length > 0 && (
          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "24px",
            alignItems: "flex-start",
            marginBottom: "24px"
          }}>
            <div style={{ flex: "2 1 500px", minWidth: "320px" }}>
              <p style={{ fontSize: "15px", fontWeight: "600", color: "#3A6EA5", marginBottom: "4px" }}>
                Preview & Edit
              </p>
              <p style={{ fontSize: "13px", color: "#6B6B6B", marginBottom: "20px" }}>
                Check each subject below. Click to edit if anything looks wrong.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {orderedDays.map((day) => (
                  <div key={day} style={{
                    background: "#FFFDF8",
                    border: "1px solid #E7D8C4",
                    boxShadow: "0 8px 20px rgba(31,41,55,0.06)",
                    borderRadius: "16px",
                    padding: "20px"
                  }}>
                    <h3 style={{
                      fontSize: "15px",
                      fontWeight: "700",
                      color: "#3A6EA5",
                      marginBottom: "12px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid #E7D8C4"
                    }}>
                      {day}
                    </h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {groupedByDay[day].map((slot) => (
                        <div
                          key={slot.originalIndex}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "90px 1fr",
                            gap: "12px",
                            alignItems: "center",
                            padding: "8px 12px",
                            background: "#F4E7D3",
                            borderRadius: "8px"
                          }}
                        >
                          <span style={{ fontSize: "13px", color: "#6B6B6B" }}>
                            Period {slot.period_no}
                          </span>
                          <input
                            value={slot.subject}
                            onChange={(e) => updateSubject(slot.originalIndex, e.target.value)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "6px",
                              border: "1px solid #E7D8C4",
                              fontSize: "13px",
                              background: "white",
                              fontFamily: "Manrope, sans-serif"
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleSave}
                disabled={saved}
                style={{
                  marginTop: "20px",
                  width: "100%",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "none",
                  background: saved ? "#9E8B76" : "#2C2C2C",
                  color: "white",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: saved ? "not-allowed" : "pointer"
                }}
              >
                {saved ? "✓ Saved!" : "Confirm & Save Timetable"}
              </button>
            </div>

            <div style={{
              flex: "1 1 240px",
              minWidth: "200px",
              display: "flex",
              justifyContent: "center",
              position: "sticky",
              top: "40px"
            }}>
              <img
                src="/parse.jpg"
                alt="Timetable parsed"
                style={{
                  width: "100%",
                  maxWidth: "280px",
                  height: "auto",
                  minHeight: "500px",
                  objectFit: "cover",
                  borderRadius: "16px"
                }}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  )
}