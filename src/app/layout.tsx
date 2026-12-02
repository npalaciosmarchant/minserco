import type { Metadata } from "next"
import { Fira_Code, Plus_Jakarta_Sans } from "next/font/google"
import "./globals.css"
import AppShell from "@/components/layout/AppShell"

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

export const metadata: Metadata = {
  title: "Minserco - Sistema de Gestión Operacional",
  description: "Plataforma de gestión de mantenciones, reparaciones, fabricación y logística",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={jakarta.variable + " " + firaCode.variable + " h-full antialiased"}>
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
