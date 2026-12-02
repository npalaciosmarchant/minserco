"use client"

import React from "react"

interface Stat {
  label: string
  value: string | number
  color?: string
}

interface PageShellProps {
  icon: React.ElementType
  title: string
  subtitle?: string
  color?: string
  stats?: Stat[]
  actions?: React.ReactNode
  children: React.ReactNode
}

export default function PageShell({
  icon: Icon,
  title,
  subtitle,
  color = "var(--ds-accent)",
  stats,
  actions,
  children,
}: PageShellProps) {
  return (
    <div className="flex flex-col h-full min-h-0">

      {/* Page header */}
      <div className="shrink-0 px-6 pt-5 pb-4 page-head-in">
        <div className="flex items-center justify-between gap-4 flex-wrap">

          {/* Left: icon + title + stats */}
          <div className="flex items-center gap-4 flex-wrap min-w-0">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: color + "14", border: "1px solid " + color + "26" }}
            >
              <Icon size={22} strokeWidth={1.9} style={{ color }} />
            </div>

            <div className="min-w-0">
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight" style={{ color: "var(--ds-fg)" }}>
                {title}
              </h1>
              {subtitle && (
                <p className="text-[12.5px] mt-0.5 leading-tight font-medium" style={{ color: "var(--ds-fg-muted)" }}>
                  {subtitle}
                </p>
              )}
            </div>

            {stats && stats.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <div className="h-6 w-px" style={{ background: "var(--ds-border)" }} />
                {stats.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl rv"
                    style={{
                      ["--i" as string]: i,
                      background: (s.color ?? color) + "0F",
                      border: "1px solid " + (s.color ?? color) + "22",
                    }}
                  >
                    <span className="text-[16px] font-extrabold leading-none" style={{ color: s.color ?? color }}>
                      {s.value}
                    </span>
                    <span className="text-[11.5px] font-semibold" style={{ color: "var(--ds-fg-muted)" }}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      </div>

      {/* Content */}
      <div
        className="flex-1 overflow-auto px-6 pb-8 pt-2"
        style={{ background: "transparent" }}
      >
        {children}
      </div>
    </div>
  )
}
