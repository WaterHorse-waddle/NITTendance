"use client"

import { useState } from "react"

export default function ClassListPage() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)

    const formData = new FormData()
    formData.append("file", file)

    const res = await fetch("https://nittendance.up.railway.app/cr/upload-classlist", {
      method: "POST",
      body: formData
    })

    const data = await res.json()
    setResult(`Successfully updated ${data.updated} students.`)
    setLoading(false)
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#e8d6b6",
      padding: "40px 24px",
      fontFamily: "system-ui, sans-serif"
    }}>
      <div style={{ maxWidth: "600px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#1C1C1C", marginBottom: "8px" }}>
          Upload Class List
        </h1>
        <p style={{ color: "#3D3D3D", marginBottom: "8px" }}>
          Upload a CSV file with columns: <strong>roll_no</strong> and <strong>section</strong>
        </p>
        <p style={{ fontSize: "13px", color: "#6B6B6B", marginBottom: "32px" }}>
          Example: 110125093, A
        </p>

        <div style={{ background: "#EDE8DC", borderRadius: "16px", padding: "24px", marginBottom: "24px" }}>
          <label
            htmlFor="csv-upload"
            style={{
              display: "block",
              border: "2px dashed #9E8B76",
              borderRadius: "12px",
              padding: "32px",
              textAlign: "center",
              cursor: "pointer",
              background: "#F5F0E8",
              marginBottom: "16px"
            }}
          >
            <p style={{ fontSize: "15px", fontWeight: "600", color: "#1C1C1C", margin: "0 0 4px" }}>
              {file ? `${file.name}` : "Click to upload CSV"}
            </p>
            <p style={{ fontSize: "13px", color: "#6B6B6B", margin: 0 }}>
              .csv files only
            </p>
            <input
              id="csv-upload"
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
            {loading ? "Uploading..." : "Upload Class List"}
          </button>

          {result && (
            <p style={{ color: "#4A7C59", fontWeight: "600", marginTop: "12px", textAlign: "center" }}>
              ✓ {result}
            </p>
          )}
        </div>

        
          <a href="/cr"
          style={{
            display: "block",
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