"use client"

import { useEffect, useState } from "react"
import {
  mantenciones, proyectos, reparaciones, bodega, importaciones,
  contratos, cotizaciones, ordenesTrabajo, gastos,
} from "@/lib/store"
import {
  Mantencion, Proyecto, Reparacion, ItemBodega, Importacion,
  ContratoArriendo, Cotizacion, OrdenTrabajo, Gasto,
} from "@/lib/types"
import {
  Wrench, Settings, Package, AlertTriangle, ArrowRight,
  KeyRound, FileText, ClipboardList, Activity,
  CheckCircle2, ChevronRight,
} from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/auth"
import { StorageMeter } from "@/components/StorageMeter"
import { MarcarAsistencia } from "@/components/MarcarAsistencia"
import { SorteoTestSemanal } from "@/components/SorteoTestSemanal"
import { CountUp, useInView } from "@/lib/useMotion"

/* ── Tarjeta bento: entra escalonada y dispara sus animaciones al verse ── */
function BCard({
  className = "", href, i = 0, children,
}: { className?: string; href?: string; i?: number; children: React.ReactNode }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const cls = "bc rv " + className + (inView ? " in" : "")
  const style = { ["--i" as string]: i } as React.CSSProperties
  if (href) {
    return (
      <Link href={href} className={cls} style={style}>
        <div ref={ref}>{children}</div>
      </Link>
    )
  }
  return <div className={cls} style={style}><div ref={ref}>{children}</div></div>
}

/* ── Barras verticales (crecen al entrar) ── */
function BarsChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const W = 300, H = 170, padB = 26, padT = 20
  const max = Math.max(...data.map(d => d.value), 1)
  const band = W / data.length
  const barW = Math.min(52, band * 0.55)
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={data.map(d => d.label + ": " + d.value).join(", ")}>
        <line className="gl" x1="0" x2={W} y1={H - padB} y2={H - padB} />
        {data.map((d, i) => {
          const h = Math.max(4, ((H - padB - padT) * d.value) / max)
          const x = band * i + (band - barW) / 2
          const y = H - padB - h
          return (
            <g key={d.label}>
              <rect className="bx" style={{ ["--k" as string]: i } as React.CSSProperties}
                x={x} y={y} width={barW} height={h} rx={9} fill={d.color}>
                <title>{d.label}: {d.value}</title>
              </rect>
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" style={{ fill: d.color, fontWeight: 800, fontSize: 13 }}>{d.value}</text>
              <text x={x + barW / 2} y={H - 8} textAnchor="middle">{d.label}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ── Dona (los arcos se dibujan al entrar) ── */
function DonutChart({ data, go }: { data: { label: string; value: number; color: string }[]; go: boolean }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (total === 0) return null
  const r = 44, C = 2 * Math.PI * r
  const vis = data.filter(d => d.value > 0)
  const offs = vis.map((_, i) => vis.slice(0, i).reduce((s, d) => s + (d.value / total) * C, 0))
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <div className="relative shrink-0" style={{ width: 132, height: 132 }}>
        <svg viewBox="0 0 120 120" style={{ width: 132, height: 132, transform: "rotate(-90deg)" }}>
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--ds-muted)" strokeWidth="14" />
          {vis.map((d, i) => {
            const len = (d.value / total) * C
            const off = offs[i]
            return (
              <circle key={d.label} cx="60" cy="60" r={r} fill="none" stroke={d.color} strokeWidth="14"
                strokeDasharray={go ? `${Math.max(len - 3, 0.5)} ${C}` : `0 ${C}`}
                strokeDashoffset={-off}
                style={{ transition: `stroke-dasharray 900ms var(--ease-out) ${300 + i * 120}ms` }}>
                <title>{d.label}: {d.value}</title>
              </circle>
            )
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <b className="block text-[26px] font-extrabold leading-none tracking-tight"><CountUp value={total} /></b>
            <span className="text-[11px] font-semibold" style={{ color: "var(--ds-fg-muted)" }}>total</span>
          </div>
        </div>
      </div>
      <div className="lgd flex-1" style={{ minWidth: 120 }}>
        {data.map(d => (
          <div key={d.label}>
            <i className="sq" style={{ ["--t" as string]: d.color } as React.CSSProperties} />
            {d.label}
            <span className="v" style={{ color: d.color }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Gastos por mes (barras + línea + tooltip) ── */
const compact = (n: number) =>
  n >= 1_000_000 ? "$" + (n / 1_000_000).toFixed(1).replace(".", ",") + "M"
  : n >= 1_000 ? "$" + Math.round(n / 1_000) + "K" : "$" + n

function GastosChart({ meses }: { meses: { key: string; label: string; total: number }[] }) {
  const [hov, setHov] = useState<number | null>(null)
  const W = 600, H = 250, padL = 46, padR = 12, padT = 16, padB = 30
  const rawMax = Math.max(...meses.map(m => m.total), 1)
  const step = Math.pow(10, Math.floor(Math.log10(rawMax)))
  const max = Math.ceil(rawMax / step) * step
  const band = (W - padL - padR) / meses.length
  const barW = Math.min(58, band * 0.56)
  const ih = H - padT - padB
  const pts = meses.map((m, i) => ({
    x: padL + band * i + band / 2,
    y: padT + ih - (m.total / max) * ih,
  }))
  const line = pts.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ")
  const last = meses.length - 1
  return (
    <div className="chart" style={{ height: "auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ display: "block", height: "auto" }} role="img"
        aria-label={"Gastos mensuales: " + meses.map(m => m.label + " " + compact(m.total)).join(", ")}>
        {[0, 1, 2, 3].map(t => {
          const y = padT + (ih * t) / 3
          return (
            <g key={t}>
              <line className="gl" x1={padL} x2={W - padR} y1={y} y2={y} />
              <text x={padL - 8} y={y + 4} textAnchor="end">{compact(Math.round(max - (max * t) / 3))}</text>
            </g>
          )
        })}
        {meses.map((m, i) => {
          const h = Math.max(3, (m.total / max) * ih)
          const x = padL + band * i + (band - barW) / 2
          const isNow = i === last
          return (
            <g key={m.key}>
              <rect className="bx" style={{ ["--k" as string]: i } as React.CSSProperties}
                x={x} y={padT + ih - h} width={barW} height={h} rx={10}
                fill={isNow ? "var(--ds-orange)" : hov === i ? "#B9CAEC" : "#D8E2F6"} />
              <text x={padL + band * i + band / 2} y={H - 8} textAnchor="middle">{m.label}</text>
            </g>
          )
        })}
        <path className="ln" d={line} />
        {pts.map((p, i) => <circle key={i} className="pt" cx={p.x} cy={p.y} r={4.5} />)}
        {meses.map((m, i) => (
          <rect key={m.key} className="hit" x={padL + band * i} y={0} width={band} height={H}
            onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}
            onFocus={() => setHov(i)} onBlur={() => setHov(null)} tabIndex={0}
            aria-label={m.label + ": " + m.total.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })} />
        ))}
      </svg>
      {meses.map((m, i) => {
        const prev = i > 0 ? meses[i - 1].total : 0
        const d = prev > 0 ? ((m.total - prev) / prev) * 100 : null
        return (
          <div key={m.key} className={"ttp" + (hov === i ? " on" : "")}
            style={{ left: (pts[i].x / W) * 100 + "%", top: (pts[i].y / H) * 100 + "%" }}>
            <b>{m.total.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })}</b>
            <span>{m.label}{d != null ? " · " + (d >= 0 ? "+" : "") + d.toFixed(1).replace(".", ",") + "% vs mes anterior" : ""}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ── Timeline ── */
type Ev = { id: string; tipo: string; titulo: string; fecha: string; tone: string }

function buildTimeline(
  ms: Mantencion[], ps: Proyecto[], rs: Reparacion[],
  imps: Importacion[], cots: Cotizacion[], ots: OrdenTrabajo[]
): Ev[] {
  return [
    ...ms.map(m => ({ id: m.id, tipo: "Mantención", titulo: m.equipo, fecha: m.creadoEn, tone: "tone-a" })),
    ...ps.map(p => ({ id: p.id, tipo: "Fabricación", titulo: p.nombre, fecha: p.creadoEn, tone: "tone-o" })),
    ...rs.map(r => ({ id: r.id, tipo: "Reparación", titulo: r.equipo, fecha: r.creadoEn, tone: "tone-b" })),
    ...imps.map(i => ({ id: i.id, tipo: "Importación", titulo: i.descripcion.slice(0, 32), fecha: i.creadoEn, tone: "tone-b" })),
    ...cots.map(c => ({ id: c.id, tipo: "Cotización", titulo: c.numero + " — " + c.cliente, fecha: c.creadoEn, tone: "tone-g" })),
    ...ots.map(o => ({ id: o.id, tipo: "Orden de trabajo", titulo: o.numero + " — " + o.cliente, fecha: o.creadoEn, tone: "tone-o" })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6)
}

function fFecha(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("es-CL", { day: "2-digit", month: "short" })
  } catch { return iso }
}
function fCLP(n: number) {
  return n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })
}
// Solo estas personas ven el gráfico de gastos del panel (Nicolas Palacios y Sergio Albornoz)
const VEN_GASTOS = [
  "775ac015-5cd8-4082-8ba3-3b741d8a99f7",
  "0736e01c-cbc0-4869-b51f-0da250314d5f",
]

function saludo() {
  const h = new Date().getHours()
  if (h < 12) return "Buenos días"
  if (h < 19) return "Buenas tardes"
  return "Buenas noches"
}

export default function Dashboard() {
  const { user } = useAuth()
  const [ms, setMs] = useState<Mantencion[]>([])
  const [ps, setPs] = useState<Proyecto[]>([])
  const [rs, setRs] = useState<Reparacion[]>([])
  const [bs, setBs] = useState<ItemBodega[]>([])
  const [imps, setImps] = useState<Importacion[]>([])
  const [cs, setCs] = useState<ContratoArriendo[]>([])
  const [cots, setCots] = useState<Cotizacion[]>([])
  const [ots, setOts] = useState<OrdenTrabajo[]>([])
  const [gs, setGs] = useState<Gasto[]>([])
  const [alertasAbierto, setAlertasAbierto] = useState(false)
  const [rango, setRango] = useState<3 | 6>(6)
  const [cargado, setCargado] = useState(false)

  useEffect(() => {
    setMs(mantenciones.getAll())
    setPs(proyectos.getAll())
    setRs(reparaciones.getAll())
    setBs(bodega.getAll())
    setImps(importaciones.getAll())
    const hoy = new Date().toISOString().slice(0, 10)
    contratos.getAll().forEach(c => {
      if (c.estado === "activo" && c.fechaTermino < hoy) contratos.update(c.id, { estado: "vencido" })
    })
    setCs(contratos.getAll())
    setCots(cotizaciones.getAll())
    setOts(ordenesTrabajo.getAll())
    setGs(gastos.getAll())
    setCargado(true)
  }, [])

  const hoy = new Date().toISOString().slice(0, 10)
  const puedeVerGastos = !!user && VEN_GASTOS.includes(user.id)
  const primerNombre = user?.nombre?.split(" ")[0] ?? "equipo"
  const fechaHoy = new Date().toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  const arriendosAlerta = cs.filter(c => {
    if (c.estado === "finalizado" || c.estado === "suspendido") return false
    return Math.ceil((new Date(c.fechaTermino).getTime() - new Date(hoy).getTime()) / 86400000) <= (c.diasAviso ?? 7)
  })

  const alertasBanner = [
    ...bs.filter(i => i.cantidad <= i.cantidadMinima).map(i => ({
      msg: "Stock bajo: " + i.nombre + " — " + i.cantidad + " " + i.unidad + " restantes",
      href: "/bodega", nivel: i.cantidad === 0 ? "critico" : "adv",
    })),
    ...ms.filter(m => m.estado === "pendiente" && m.proximaMantencion && m.proximaMantencion <= hoy).map(m => ({
      msg: "Mantención vencida: " + m.equipo, href: "/mantencion", nivel: "adv",
    })),
    ...arriendosAlerta.map(c => {
      const d = Math.ceil((new Date(c.fechaTermino).getTime() - new Date(hoy).getTime()) / 86400000)
      return {
        msg: d < 0 ? "Contrato vencido: " + c.equipo : "Contrato por vencer: " + c.equipo + " (faltan " + d + " días)",
        href: "/arriendo", nivel: d < 0 ? "critico" : "adv",
      }
    }),
  ]
  // Primero las críticas; el resto conserva su orden
  const alertasOrdenadas = [...alertasBanner].sort((a, b) => (b.nivel === "critico" ? 1 : 0) - (a.nivel === "critico" ? 1 : 0))
  const criticas = alertasBanner.filter(a => a.nivel === "critico").length

  const stockCritico = bs.filter(x => x.cantidad <= x.cantidadMinima)
  // Los que tienen un mínimo definido primero, luego los de menor existencia
  const stockOrdenado = [...stockCritico].sort((a, b) =>
    (b.cantidadMinima > 0 ? 1 : 0) - (a.cantidadMinima > 0 ? 1 : 0) || a.cantidad - b.cantidad)

  const kpis = [
    {
      href: "/mantencion", label: "Mantención", Icon: Wrench, tone: "tone-a",
      valor: ms.filter(x => x.estado !== "completado").length,
      total: ms.length, sufijo: "pendientes",
    },
    {
      href: "/reparacion", label: "Reparación", Icon: Settings, tone: "tone-b",
      valor: rs.filter(x => x.estado !== "entregado").length,
      total: rs.length, sufijo: "en progreso",
    },
    {
      href: "/bodega", label: "Stock crítico", Icon: Package,
      tone: bs.some(x => x.cantidad === 0) ? "tone-r" : "tone-a",
      valor: stockCritico.length,
      total: bs.length, sufijo: "ítems bajo mínimo",
    },
    {
      href: "/arriendo", label: "Arriendos", Icon: KeyRound, tone: "tone-o",
      valor: cs.filter(c => c.estado === "activo").length,
      total: cs.length, sufijo: arriendosAlerta.length > 0 ? arriendosAlerta.length + " alertas" : "activos",
    },
    {
      href: "/ordenes", label: "Órdenes de trabajo", Icon: ClipboardList, tone: "tone-b",
      valor: ots.filter(o => o.estado !== "completada" && o.estado !== "cancelada").length,
      total: ots.length, sufijo: "en curso",
    },
  ]
  const cotAceptadas = cots.filter(c => c.estado === "aceptada").reduce((s, c) => s + c.total, 0)

  const timeline = buildTimeline(ms, ps, rs, imps, cots, ots)

  const mantencionStats = [
    { label: "Pendiente",  value: ms.filter(m => m.estado === "pendiente").length,  color: "#F59E0B" },
    { label: "En proceso", value: ms.filter(m => m.estado === "en_proceso").length, color: "#3B82F6" },
    { label: "Completado", value: ms.filter(m => m.estado === "completado").length, color: "#10B981" },
  ]
  const totalMant = mantencionStats.reduce((s, r) => s + r.value, 0)

  const otStats = [
    { label: "Pendiente",  value: ots.filter(o => o.estado === "pendiente").length, color: "#F59E0B" },
    { label: "En curso",   value: ots.filter(o => o.estado === "en_curso").length,  color: "#3B82F6" },
    { label: "Completada", value: ots.filter(o => o.estado === "completada").length, color: "#10B981" },
    { label: "Cancelada",  value: ots.filter(o => o.estado === "cancelada").length, color: "#EF4444" },
  ]
  const totalOT = otStats.reduce((s, r) => s + r.value, 0)

  const repPieData = [
    { label: "Recibido",  value: rs.filter(r => r.estado === "recibido").length,      color: "#F59E0B" },
    { label: "Reparando", value: rs.filter(r => r.estado === "en_reparacion").length, color: "#3B82F6" },
    { label: "Listo",     value: rs.filter(r => r.estado === "listo").length,         color: "#10B981" },
    { label: "Entregado", value: rs.filter(r => r.estado === "entregado").length,     color: "#94A3B8" },
  ].filter(d => d.value > 0)

  // Avance operacional (mantenciones + reparaciones + órdenes, sin canceladas)
  const hechas = ms.filter(m => m.estado === "completado").length
    + rs.filter(r => r.estado === "entregado").length
    + ots.filter(o => o.estado === "completada").length
  const pendientes = ms.filter(m => m.estado === "pendiente").length
    + rs.filter(r => r.estado === "recibido").length
    + ots.filter(o => o.estado === "pendiente").length
  const totalAvance = ms.length + rs.length + ots.filter(o => o.estado !== "cancelada").length
  const enCurso = Math.max(totalAvance - hechas - pendientes, 0)
  const pctAvance = totalAvance > 0 ? Math.round((hechas / totalAvance) * 100) : 0
  const RING_C = 2 * Math.PI * 70

  const progreso = [
    { label: "Mantenciones", hecho: ms.filter(m => m.estado === "completado").length, total: ms.length, tone: "tone-a" },
    { label: "Reparaciones entregadas", hecho: rs.filter(r => r.estado === "entregado").length, total: rs.length, tone: "tone-b" },
    { label: "Órdenes completadas", hecho: ots.filter(o => o.estado === "completada").length, total: ots.filter(o => o.estado !== "cancelada").length, tone: "tone-g" },
  ]

  // Gastos (CLP) por mes — solo Nicolas y Sergio
  const mesesGasto = (() => {
    const out: { key: string; label: string; total: number }[] = []
    const base = new Date()
    for (let k = rango - 1; k >= 0; k--) {
      const d = new Date(base.getFullYear(), base.getMonth() - k, 1)
      const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")
      const lab = d.toLocaleDateString("es-CL", { month: "short" }).replace(".", "")
      const total = gs.filter(g => g.moneda === "CLP" && g.fecha?.slice(0, 7) === key).reduce((s, g) => s + g.monto, 0)
      out.push({ key, label: lab.charAt(0).toUpperCase() + lab.slice(1), total })
    }
    return out
  })()
  const gastoMes = mesesGasto[mesesGasto.length - 1]?.total ?? 0
  const hayGastos = gs.some(g => g.moneda === "CLP")

  const [refRep, repIn] = useInView<HTMLDivElement>()

  return (
    <div className="px-6 pb-10 pt-3">
      <div className="bento">

        {/* ── Bienvenida ── */}
        <div className="bc bc-hero c8 rv" style={{ ["--i" as string]: 0 } as React.CSSProperties}>
          <svg className="dots" viewBox="0 0 300 230" aria-hidden="true">
            {Array.from({ length: 7 }).flatMap((_, r) => Array.from({ length: 10 }).map((__, c) => (
              <circle key={r + "-" + c} cx={20 + c * 30} cy={14 + r * 30} r={Math.max(0.6, 3.2 - (9 - c) * 0.3 - r * 0.18)} fill="var(--ds-orange)" opacity={0.55} />
            )))}
          </svg>
          <div className="relative">
            <p className="text-[12px] font-bold first-letter:uppercase" style={{ color: "var(--ds-orange-ink)" }}>{fechaHoy}</p>
            <h2 className="mt-2">{saludo()}, {primerNombre}</h2>
            <p>Resumen operacional del sistema Minserco: lo que está en marcha y lo que necesita tu atención.</p>
          </div>
          <div className="chips">
            <span className="chip tone-g"><span className="d"><CheckCircle2 size={13} /></span>
              <CountUp value={ms.filter(x => x.estado === "completado").length + rs.filter(x => x.estado === "entregado").length} /> completados</span>
            <span className="chip tone-b"><span className="d"><Activity size={13} /></span>
              <CountUp value={ms.filter(x => x.estado !== "completado").length + rs.filter(x => x.estado !== "entregado").length} /> en progreso</span>
            <span className={"chip " + (alertasBanner.length > 0 ? "tone-r" : "tone-g")}><span className="d"><AlertTriangle size={13} /></span>
              <CountUp value={alertasBanner.length} /> alertas</span>
          </div>
        </div>

        {/* ── Avance operacional (anillo) ── */}
        <BCard className="c4" i={1}>
          <div className="bc-h"><div><h3>Avance operacional</h3><small>Mantención, reparación y órdenes</small></div></div>
          <div className="rng" role="img" aria-label={"Avance operacional: " + pctAvance + "% completado"}>
            <svg viewBox="0 0 176 176">
              <circle className="bgc" cx="88" cy="88" r="70" />
              <circle className="fgc" cx="88" cy="88" r="70" stroke="var(--ds-success)"
                style={{ ["--c" as string]: RING_C, ["--o" as string]: RING_C * (1 - pctAvance / 100) } as React.CSSProperties} />
            </svg>
            <div className="mid"><b><CountUp value={pctAvance} format={n => Math.round(n) + "%"} /></b><span>completado</span></div>
          </div>
          <div className="lgd">
            <div className="tone-g"><i className="sq" />Completado<span className="v">{hechas}</span></div>
            <div className="tone-b"><i className="sq" />En curso<span className="v">{enCurso}</span></div>
            <div className="tone-a"><i className="sq" />Pendiente<span className="v">{pendientes}</span></div>
          </div>
        </BCard>

        {/* ── Asistencia, test semanal y almacenamiento (componentes originales) ── */}
        <div className="c12 stackg">
          <MarcarAsistencia />
          <SorteoTestSemanal />
        </div>

        {/* ── KPIs ── */}
        {kpis.map(({ href, label, Icon, tone, valor, total, sufijo }, i) => (
          <BCard key={href} href={href} className={"c2 kpi " + tone} i={i + 2}>
            <div className="kpi-top">
              <span className="kic"><Icon size={19} /></span>
              <span className="tg">{total} total</span>
            </div>
            <div className="kpi-lab">{label}</div>
            <div className="kpi-val">
              {cargado ? <CountUp value={valor} /> : <span className="skeleton" style={{ display: "inline-block", width: 56, height: 32 }} />}
            </div>
            <div className="kpi-sub">{sufijo}</div>
            <div className="pbar"><b style={{ ["--p" as string]: total > 0 ? Math.min(valor / total, 1) : 0 } as React.CSSProperties} /></div>
          </BCard>
        ))}
        <BCard href="/cotizaciones" className="c2 kpi tone-g" i={7}>
          <div className="kpi-top">
            <span className="kic"><FileText size={19} /></span>
            <span className="tg">{cots.length} total</span>
          </div>
          <div className="kpi-lab">Cotizaciones</div>
          <div className="kpi-val sm">
            {cargado ? <CountUp value={cotAceptadas} format={n => fCLP(Math.round(n))} /> : <span className="skeleton" style={{ display: "inline-block", width: 96, height: 26 }} />}
          </div>
          <div className="kpi-sub">en cotiz. aceptadas</div>
          <div className="pbar"><b style={{ ["--p" as string]: cots.length > 0 ? cots.filter(c => c.estado === "aceptada").length / cots.length : 0 } as React.CSSProperties} /></div>
        </BCard>

        {/* ── Gastos por mes (solo Nicolas y Sergio) + avance por módulo ── */}
        {puedeVerGastos && (
          <BCard className="c7" i={8}>
            <div className="bc-h">
              <div>
                <h3>Gastos por mes</h3>
                <small>
                  {hayGastos ? (
                    <>Este mes: {fCLP(gastoMes)}
                    </>
                  ) : "Aún no hay gastos registrados"}
                </small>
              </div>
              <div className="seg" role="group" aria-label="Rango de meses">
                {([3, 6] as const).map(n => (
                  <button key={n} type="button" className={rango === n ? "on" : ""} aria-pressed={rango === n}
                    onClick={e => { e.preventDefault(); setRango(n) }}>{n} meses</button>
                ))}
              </div>
            </div>
            <GastosChart meses={mesesGasto} />
          </BCard>
        )}

        <BCard className={puedeVerGastos ? "c5" : "c12"} i={9}>
          <div className="bc-h"><div><h3>Avance por módulo</h3><small>Lo finalizado sobre el total</small></div></div>
          <div className="stackg">
            {progreso.map(p => {
              const pct = p.total > 0 ? p.hecho / p.total : 0
              return (
                <div key={p.label} className={"prow " + p.tone}>
                  <div className="t">{p.label}<span>{p.hecho} de {p.total} · {Math.round(pct * 100)}%</span></div>
                  <div className="pbar"><b style={{ ["--p" as string]: pct } as React.CSSProperties} /></div>
                </div>
              )
            })}
          </div>
        </BCard>

        {/* ── Gráficos por módulo ── */}
        <BCard className="c4" i={10}>
          <div className="bc-h">
            <div className="flex items-center gap-3">
              <span className="kic tone-a" style={{ width: 36, height: 36, flexBasis: 36 }}><Wrench size={16} /></span>
              <div><h3>Mantenciones</h3><small>{totalMant} registradas</small></div>
            </div>
          </div>
          {totalMant === 0
            ? <p className="py-8 text-center text-[13px]" style={{ color: "var(--ds-fg-subtle)" }}>Sin mantenciones registradas</p>
            : <BarsChart data={mantencionStats} />}
        </BCard>

        <div className="bc rv c4" ref={refRep} style={{ ["--i" as string]: 11 } as React.CSSProperties}>
          <div className="bc-h">
            <div className="flex items-center gap-3">
              <span className="kic tone-b" style={{ width: 36, height: 36, flexBasis: 36 }}><Settings size={16} /></span>
              <div><h3>Reparaciones</h3><small>{rs.length} registradas</small></div>
            </div>
          </div>
          {rs.length === 0
            ? <p className="py-8 text-center text-[13px]" style={{ color: "var(--ds-fg-subtle)" }}>Sin reparaciones registradas</p>
            : <DonutChart data={repPieData} go={repIn} />}
        </div>

        <BCard className="c4" i={12}>
          <div className="bc-h">
            <div className="flex items-center gap-3">
              <span className="kic tone-o" style={{ width: 36, height: 36, flexBasis: 36 }}><ClipboardList size={16} /></span>
              <div><h3>Órdenes de trabajo</h3><small>{totalOT} registradas</small></div>
            </div>
          </div>
          {totalOT === 0
            ? <p className="py-8 text-center text-[13px]" style={{ color: "var(--ds-fg-subtle)" }}>Sin órdenes registradas</p>
            : <BarsChart data={otStats} />}
        </BCard>

        {/* ── Alertas ── */}
        <BCard className="c4" i={13}>
          <div className="bc-h">
            <div>
              <h3>Alertas</h3>
              <small>{alertasBanner.length === 0 ? "Todo en orden" : (criticas > 0 ? criticas + " crítica" + (criticas > 1 ? "s" : "") + " · " : "") + alertasBanner.length + " requieren atención"}</small>
            </div>
          </div>
          {alertasBanner.length === 0 ? (
            <div className="py-6 text-center">
              <CheckCircle2 size={26} className="mx-auto mb-2" style={{ color: "var(--ds-success)" }} />
              <p className="text-[13px]" style={{ color: "var(--ds-fg-muted)" }}>Sin alertas activas</p>
            </div>
          ) : (
            <>
              <div>
                {(alertasAbierto ? alertasOrdenadas : alertasOrdenadas.slice(0, 4)).map((a, i) => (
                  <Link key={i} href={a.href} className={"al " + (a.nivel === "critico" ? "tone-r" : "tone-a")}>
                    <span className="kic"><AlertTriangle size={16} /></span>
                    <div className="min-w-0"><b className="line-clamp-2">{a.msg}</b></div>
                    <ArrowRight size={15} className="go" />
                  </Link>
                ))}
              </div>
              {alertasOrdenadas.length > 4 && (
                <button type="button" onClick={() => setAlertasAbierto(v => !v)}
                  className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl py-2 text-[12.5px] font-bold"
                  style={{ background: "var(--ds-bg)", color: "var(--ds-navy)" }}>
                  {alertasAbierto ? "Ver menos" : "Ver todas (" + alertasOrdenadas.length + ")"}
                  <ChevronRight size={14} style={{ transform: alertasAbierto ? "rotate(-90deg)" : "rotate(90deg)", transition: "transform 250ms" }} />
                </button>
              )}
            </>
          )}
        </BCard>

        {/* ── Actividad reciente ── */}
        <BCard className="c4" i={14}>
          <div className="bc-h"><div><h3>Actividad reciente</h3><small>Últimos registros</small></div></div>
          {timeline.length === 0 ? (
            <p className="py-6 text-center text-[13px]" style={{ color: "var(--ds-fg-subtle)" }}>Sin actividad todavía</p>
          ) : (
            <div className="tl">
              {timeline.map((ev, i) => (
                <div key={ev.id + i} className={"it " + ev.tone}>
                  <b className="truncate">{ev.titulo}</b>
                  <small>{ev.tipo} · {fFecha(ev.fecha)}</small>
                </div>
              ))}
            </div>
          )}
        </BCard>

        {/* ── Stock crítico ── */}
        <BCard className="c4" i={15}>
          <div className="bc-h">
            <div><h3>Stock crítico</h3><small>{stockCritico.length} ítems bajo el mínimo</small></div>
            <Link href="/bodega" className="text-[12.5px] font-bold" style={{ color: "var(--ds-navy)" }}>Ver bodega →</Link>
          </div>
          {stockOrdenado.length === 0 ? (
            <div className="py-6 text-center">
              <CheckCircle2 size={26} className="mx-auto mb-2" style={{ color: "var(--ds-success)" }} />
              <p className="text-[13px]" style={{ color: "var(--ds-fg-muted)" }}>Stock en niveles normales</p>
            </div>
          ) : (
            <div>
              {stockOrdenado.slice(0, 5).map(item => (
                <div key={item.id} className={"al " + (item.cantidad === 0 ? "tone-r" : "tone-a")} style={{ cursor: "default" }}>
                  <span className="kic"><Package size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <b className="truncate">{item.nombre}</b>
                    <small>mín: {item.cantidadMinima} {item.unidad}</small>
                  </div>
                  <span className="tg">{item.cantidad} {item.unidad}</span>
                </div>
              ))}
            </div>
          )}
        </BCard>

        {/* ── Almacenamiento (componente original) ── */}
        <div className="c12">
          <StorageMeter />
        </div>

      </div>
    </div>
  )
}
