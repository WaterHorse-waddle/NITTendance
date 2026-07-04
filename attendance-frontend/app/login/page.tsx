"use client"

import { useState } from "react"

export default function LoginPage() {
  const [role, setRole] = useState<"student" | "cr" | null>(null)

  const handleDAuth = () => {
    if (role) {
      window.location.href = `https://nittendance.up.railway.app/auth/login?role=${role}`
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#F4E7D3",
        padding: "16px",
      }}
    >
      {/* Left image */}
      <img
        src="/imgl.png"
        alt=""
        style={{
          width: "220px",
          height: "auto",
          objectFit: "contain",
          alignSelf: "flex-end",
          flexShrink: 0,
        }}
      />

      {/* Login card */}
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#FFFDF8",
          borderRadius: "16px",
          padding: "32px",
          boxShadow: "0 12px 32px rgba(31,41,55,0.10)",
          margin: "0 24px",
          border: "1px solid #E7D8C4",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <img
            src="/nitt_logo.png"
            alt="NIT Trichy Logo"
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "50%",
              objectFit: "cover",
              margin: "0 auto 12px",
              display: "block",
            }}
          />

          <h1
            style={{
              fontSize: "22px",
              fontWeight: "700",
              margin: "0 0 4px",
              color: "#3B5BDB",
            }}
          >
            NITTendance
          </h1>

          <p
            style={{
              fontSize: "14px",
              color: "#6B7280",
              margin: 0,
            }}
          >
            The Exclusive Attendance Tracker for NITT
          </p>
        </div>

        <p
          style={{
            fontSize: "11px",
            fontWeight: "600",
            color: "#374151",
            letterSpacing: "0.1em",
            marginBottom: "10px",
          }}
        >
          SIGN IN AS
        </p>

        <button
          onClick={() => setRole("student")}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            padding: "14px",
            borderRadius: "12px",
            marginBottom: "8px",
            border:
              role === "student"
                ? "2px solid #3B5BDB"
                : "2px solid #E7D8C4",
            background: role === "student" ? "#E8EEFF" : "#FFFDF8",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontWeight: "1000",
                color: "#1F2937",
                fontSize: "15px",
              }}
            >
              Student
            </p>

            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#6B7280",
              }}
            >
              View and mark your attendance
            </p>
          </div>
        </button>

        <button
          onClick={() => setRole("cr")}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            padding: "14px",
            borderRadius: "12px",
            marginBottom: "20px",
            border:
              role === "cr"
                ? "2px solid #3B5BDB"
                : "2px solid #E7D8C4",
            background: role === "cr" ? "#E8EEFF" : "#FFFDF8",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontWeight: "1000",
                color: "#1F2937",
                fontSize: "15px",
              }}
            >
              Class Representative
            </p>

            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#6B7280",
              }}
            >
              Upload absentees, view section stats
            </p>
          </div>
        </button>

        <hr
          style={{
            border: "none",
            borderTop: "1px solid #E7D8C4",
            marginBottom: "16px",
          }}
        />

        <button
          disabled={!role}
          onClick={handleDAuth}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "12px",
            border: "none",
            background: role ? "#3B5BDB" : "#D6C9B8",
            color: "white",
            fontSize: "15px",
            fontWeight: "600",
            cursor: role ? "pointer" : "not-allowed",
          }}
        >
          Continue with DAuth
        </button>
      </div>

      {/* Right image */}
      <img
        src="/imgr.png"
        alt=""
        style={{
          width: "220px",
          height: "auto",
          objectFit: "contain",
          alignSelf: "flex-end",
          flexShrink: 0,
        }}
      />
    </main>
  )
}