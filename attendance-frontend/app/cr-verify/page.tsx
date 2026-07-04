"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { getUser } from "@/lib/auth"

export default function CRVerifyPage() {
  const [passkey, setPasskey] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { roll_no } = getUser()

  const handleVerify = async () => {
    setLoading(true)
    setError("")

    const res = await fetch("https://nittendance.up.railway.app/auth/verify-cr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roll_no, passkey })
    })

    if (res.ok) {
      router.push("/cr")
    } else {
      setError("Invalid passkey. Please try again.")
    }

    setLoading(false)
  }


  return (
    <main style={{
      minHeight: "100vh",
      background: "#C8B89A",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      fontFamily: "system-ui, sans-serif"
    }}>
      <div style={{
        background: "#EDE8DC",
        borderRadius: "20px",
        padding: "40px",
        width: "100%",
        maxWidth: "400px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.1)"
      }}>
        <h1 style={{ fontSize: "22px", fontWeight: "700", color: "#1C1C1C", marginBottom: "8px" }}>
          CR Verification
        </h1>
        <p style={{ fontSize: "14px", color: "#6B6B6B", marginBottom: "28px" }}>
          Enter your CR passkey to access the CR dashboard.
        </p>

        <input
          type="password"
          placeholder="Enter passkey"
          value={passkey}
          onChange={(e) => setPasskey(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleVerify()}
          style={{
            width: "100%",
            padding: "12px 16px",
            borderRadius: "10px",
            border: "1px solid #D4CBBA",
            fontSize: "15px",
            background: "white",
            marginBottom: "12px",
            boxSizing: "border-box"
          }}
        />

        {error && (
          <p style={{ color: "#A63D2F", fontSize: "13px", marginBottom: "12px" }}>{error}</p>
        )}

        <button
          onClick={handleVerify}
          disabled={loading || !passkey}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "10px",
            border: "none",
            background: passkey ? "#2C2C2C" : "#9E8B76",
            color: "white",
            fontSize: "15px",
            fontWeight: "600",
            cursor: passkey ? "pointer" : "not-allowed"
          }}
        >
          {loading ? "Verifying..." : "Verify"}
        </button>
      </div>
    </main>
  )
}