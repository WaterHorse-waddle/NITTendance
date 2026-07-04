"use client"

import { useState } from "react"

export default function CalendarUploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)

    const formData = new FormData()
    formData.append("file", file)

    const res = await fetch("https://nittendance.up.railway.app/calendar/upload", {
      method: "POST",
      body: formData
    })

    const data = await res.json()
    setResult(`Success!`)
    setLoading(false)
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#F4E7D3",
      padding: "40px 24px",
      fontFamily: "Manrope, sans-serif"
    }}>
      <div style={{ maxWidth: "600px", margin: "0 auto" }}>

        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#3A6EA5", marginBottom: "8px" }}>
          Academic Calendar
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "4px" }}>
          Upload the college academic calendar csv.
        </p>
        <p style={{ fontSize: "13px", color: "#6B6B6B", marginBottom: "32px" }}>
          This will be used to calculate working days and exclude holidays from attendance.
        </p>

        <div style={{
          background: "#FFFDF8",
          border: "1px solid #E7D8C4",
          boxShadow: "0 8px 20px rgba(31,41,55,0.06)",
          borderRadius: "16px",
          padding: "24px",
          marginBottom: "24px"
        }}>
          <label
            htmlFor="calendar-upload"
            style={{
              display: "block",
              border: "2px dashed #D4CBBA",
              borderRadius: "12px",
              padding: "40px",
              textAlign: "center",
              cursor: "pointer",
              background: "#F5F0E8",
              marginBottom: "16px",
              transition: "border-color 0.15s"
            }}
          >
            <p style={{ fontSize: "16px", fontWeight: "600", color: "#1C1C1C", margin: "0 0 4px" }}>
              {file ? `📄 ${file.name}` : "Click to upload CSV"}
            </p>
            <p style={{ fontSize: "13px", color: "#6B6B6B", margin: 0 }}>
              .csv files only
            </p>
            <input
              id="calendar-upload"
              type="file"
              accept=".csv"
              style={{ display: "none" }}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          <button
            onClick={handleUpload}
            disabled={!file || loading}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "10px",
              border: "none",
              background: file && !loading ? "#2C2C2C" : "#9E8B76",
              color: "white",
              fontSize: "15px",
              fontWeight: "600",
              cursor: file && !loading ? "pointer" : "not-allowed"
            }}
          >
            {loading ? "Uploading..." : "Upload Calendar"}
          </button>

          {result && (
            <p style={{ color: "#4A7C59", fontWeight: "600", marginTop: "12px", textAlign: "center" }}>
              ✓ {result}
            </p>
          )}
        </div>

      </div>
    </main>
  )
}