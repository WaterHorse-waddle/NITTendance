import type { Metadata } from "next"
import { Manrope } from "next/font/google"
import "./globals.css"
import BottomNav from "@/components/BottomNav"

const manrope = Manrope({
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "NITTendance",
  description: "NIT Trichy Attendance Tracker",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={manrope.className} style={{ paddingBottom: "80px" }}>
        <BottomNav />
        {children}
      </body>
    </html>
  )
}