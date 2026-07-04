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

function CRDashboard() {
  const params = useSearchParams()
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>([])
  const [user, setUser] = useState({ roll_no: "", name: "", batch: "" })
  const [loading, setLoading] = useState(true)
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