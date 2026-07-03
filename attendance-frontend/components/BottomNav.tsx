"use client"

import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { getUser, clearUser } from "@/lib/auth"
import { LayoutDashboard, ClipboardCheck, CalendarDays, Users, ClipboardList, LogOut } from "lucide-react"

export default function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const user = getUser()

  if (!user.roll_no) return null
  if (pathname === "/login") return null
  if (pathname === "/cr-verify") return null

  const isOnCRPage = pathname.startsWith("/cr")

  const studentTabs = [
    { label: "Dashboard", href: "/student", icon: LayoutDashboard },
    { label: "Attendance", href: "/attendance/mark", icon: ClipboardCheck },
    { label: "Timetable", href: "/timetable", icon: CalendarDays },
  ]

  const crTabs = [
    { label: "Dashboard", href: "/cr", icon: LayoutDashboard },
    { label: "Absentees", href: "/cr/absentees", icon: ClipboardList },
    { label: "Class List", href: "/cr/classlist", icon: Users },
  ]

  const tabs = isOnCRPage ? crTabs : studentTabs

  const handleLogout = () => {
    clearUser()
    router.push("/login")
  }

  return (
    <nav style={{
      position: "fixed",
      bottom: 0,
      left: 0,
      right: 0,
      background: "#EDE8DC",
      borderTop: "1px solid #D4CBBA",
      display: "flex",
      justifyContent: "space-around",
      padding: "10px 0 16px",
      fontFamily: "system-ui, sans-serif",
      zIndex: 100
    }}>
      {tabs.map((tab) => {
        const isActive = pathname === tab.href
        const Icon = tab.icon
        return (
          <Link
            key={tab.href}
            href={tab.href}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              textDecoration: "none",
              padding: "6px 20px",
              borderRadius: "12px",
              background: isActive ? "#2C2C2C" : "transparent",
              transition: "all 0.15s"
            }}
          >
            <Icon size={22} color={isActive ? "white" : "#6B6B6B"} strokeWidth={1.8} />
            <span style={{
              fontSize: "11px",
              fontWeight: "600",
              color: isActive ? "white" : "#6B6B6B"
            }}>
              {tab.label}
            </span>
          </Link>
        )
      })}

      {/* Logout */}
      <button
        onClick={handleLogout}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "4px",
          padding: "6px 20px",
          borderRadius: "12px",
          background: "transparent",
          border: "none",
          cursor: "pointer"
        }}
      >
        <LogOut size={22} color="#A63D2F" strokeWidth={1.8} />
        <span style={{
          fontSize: "11px",
          fontWeight: "600",
          color: "#A63D2F"
        }}>
          Logout
        </span>
      </button>
    </nav>
  )
}