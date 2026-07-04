"use client"

import { useState, useEffect } from "react"
import { getUser } from "@/lib/auth"

interface Student {
  roll_no: string
  name: string
}

export default function AbsenteesPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [absentees, setAbsentees] = useState<string[]>([])
  const [announcement, setAnnouncement] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [period, setPeriod] = useState(1)
  const [subject, setSubject] = useState("")
  const [loading, setLoading] = useState(true)
  const [sent, setSent] = useState(false)
  const section = "A"
  const { roll_no } = getUser()

  useEffect(() => {
    fetch(`https://nittendance.up.railway.app/cr/section/${section}`)
      .then((res) => res.json())
      .then((data) => {
        setStudents(data.students || [])
        setLoading(false)
      })
  }, [])

  const toggleAbsentee = (roll: string) => {
    setAbsentees((prev) =>
      prev.includes(roll) ? prev.filter((r) => r !== roll) : [...prev, roll]
    )
  }

  const handleSubmit = async () => {
    const payload = {
      absentees: absentees.map((roll_no) => ({
        roll_no,
        period_no: period,
        subject,
        date
      })),
      section,
      cr_roll_no: roll_no,
      announcement: announcement || `Attendance marked for ${date} Period ${period}`
    }

    const res = await fetch("https://nittendance.up.railway.app/cr/absentees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })

    if (res.ok) setSent(true)
  }

  return (
    <main style={{
      minHeight: "100vh",
background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#5E7A61", marginBottom: "4px" }}>
          Mark Absentees
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "32px" }}>
          Section {section} — select students who were absent
        </p>

        {/* Period details */}
        <div style={{
          background: "#EDE8DC",
          borderRadius: "16px",
          padding: "24px",
          marginBottom: "24px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "16px"
        }}>
          <div>
            <p style={{ fontSize: "12px", fontWeight: "600", color: "#6B6B6B", marginBottom: "6px" }}>Date</p>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #D4CBBA",
                fontSize: "14px",
                background: "white",
                boxSizing: "border-box"
              }}
            />
          </div>
          <div>
            <p style={{ fontSize: "12px", fontWeight: "600", color: "#6B6B6B", marginBottom: "6px" }}>Period</p>
            <input
              type="number"
              value={period}
              min={1}
              max={8}
              onChange={(e) => setPeriod(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #D4CBBA",
                fontSize: "14px",
                background: "white",
                boxSizing: "border-box"
              }}
            />
          </div>
          <div>
            <p style={{ fontSize: "12px", fontWeight: "600", color: "#6B6B6B", marginBottom: "6px" }}>Subject</p>
            <input
              type="text"
              value={subject}
              placeholder="e.g. MAIR21"
              onChange={(e) => setSubject(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #D4CBBA",
                fontSize: "14px",
                background: "white",
                boxSizing: "border-box"
              }}
            />
          </div>
        </div>

        {/* Student checklist */}
        <div style={{ background: "#EDE8DC", borderRadius: "16px", padding: "24px", marginBottom: "24px" }}>
          <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "16px" }}>
            Select Absentees ({absentees.length} selected)
          </p>

          {loading ? (
            <p style={{ color: "#6B6B6B" }}>Loading students...</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {students.map((student) => {
                const isAbsent = absentees.includes(student.roll_no)
                return (
                  <div
                    key={student.roll_no}
                    onClick={() => toggleAbsentee(student.roll_no)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "12px 16px",
                      background: isAbsent ? "#F5E6E3" : "#F5F0E8",
                      borderRadius: "10px",
                      cursor: "pointer",
                      border: isAbsent ? "1px solid #A63D2F" : "1px solid transparent"
                    }}
                  >
                    <div style={{
                      width: "20px",
                      height: "20px",
                      borderRadius: "6px",
                      border: isAbsent ? "none" : "2px solid #D4CBBA",
                      background: isAbsent ? "#A63D2F" : "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }}>
                      {isAbsent && <span style={{ color: "white", fontSize: "12px" }}>✓</span>}
                    </div>
                    <span style={{ fontSize: "13px", color: "#6B6B6B" }}>{student.roll_no}</span>
                    <span style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1C" }}>{student.name}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Announcement */}
        <div style={{ background: "#EDE8DC", borderRadius: "16px", padding: "24px", marginBottom: "24px" }}>
          <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", marginBottom: "12px" }}>
            Announcement (optional)
          </p>
          <textarea
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="Add a message to send to the section..."
            rows={3}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "10px",
              border: "1px solid #D4CBBA",
              fontSize: "14px",
              background: "white",
              resize: "vertical",
              boxSizing: "border-box"
            }}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={sent || absentees.length === 0 || !subject}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "10px",
            border: "none",
            background: sent ? "#9E8B76" : absentees.length > 0 && subject ? "#2C2C2C" : "#9E8B76",
            color: "white",
            fontSize: "15px",
            fontWeight: "600",
            cursor: absentees.length > 0 && subject && !sent ? "pointer" : "not-allowed"
          }}
        >
          {sent ? "✓ Submitted!" : `Mark ${absentees.length} Absent & Send Announcement`}
        </button>

        
          <a href="/cr"
          style={{
            display: "block",
            marginTop: "12px",
            textAlign: "center",
            padding: "14px",
            background: "#B5A088",
            color: "#1C1C1C",
            borderRadius: "10px",
            textDecoration: "none",
            fontWeight: "600",
            fontSize: "15px"
          }}
        >
          Back to CR Dashboard
        </a>
      </div>
    </main>
  )
}