"use client"

import { useEffect, useRef, useState } from "react"

/** true si la persona pidió reducir el movimiento en su sistema */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Devuelve [ref, visible]: visible pasa a true (una sola vez) cuando el elemento entra en pantalla. */
export function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
      const raf = requestAnimationFrame(() => setInView(true))
      return () => cancelAnimationFrame(raf)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); io.disconnect() }
    }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])

  return [ref, inView] as const
}

/** Número que "cuenta" hasta su valor final (ease-out suave, 900 ms). */
export function CountUp({
  value,
  duration = 900,
  format,
}: {
  value: number
  duration?: number
  format?: (n: number) => string
}) {
  const [shown, setShown] = useState(0)
  const fromRef = useRef(0)

  useEffect(() => {
    if (prefersReducedMotion() || duration <= 0) {
      const r = requestAnimationFrame(() => { setShown(value); fromRef.current = value })
      return () => cancelAnimationFrame(r)
    }
    const from = fromRef.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration)
      const e = 1 - Math.pow(1 - p, 4)
      const v = from + (value - from) * e
      setShown(v)
      fromRef.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  const f = format ?? ((n: number) => Math.round(n).toLocaleString("es-CL"))
  return <span className="tabular-nums">{f(shown)}</span>
}
