"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { LogOut, ChevronsLeft } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { mantenciones, bodega, reparaciones, contratos } from "@/lib/store"
import { useAuth, canAccess } from "@/lib/auth"
import { nav, adminNav, groups, TECNICO_ROUTES, type NavItem } from "./nav-config"

interface SidebarProps {
  /** Cajón abierto (solo móvil/tablet angosto) */
  open: boolean
  onClose: () => void
  /** Barra lateral compacta (solo escritorio) */
  collapsed: boolean
  onToggleCollapse: () => void
}

type Tip = { label: string; top: number; left: number } | null

export default function NavDrawer({ open, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()
  const [alertas, setAlertas] = useState({ stock: 0, mantencion: 0, reparacion: 0, arriendo: 0 })
  const [ind, setInd] = useState<{ y: number; h: number } | null>(null)
  const [tip, setTip] = useState<Tip>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const b = bodega.getAll()
    const m = mantenciones.getAll()
    const r = reparaciones.getAll()
    const hoy = new Date().toISOString().slice(0, 10)
    const cs = contratos.getAll().filter(c => c.estado === "activo" || c.estado === "vencido")
    const arr = cs.filter(c => {
      const d = Math.ceil((new Date(c.fechaTermino).getTime() - new Date(hoy).getTime()) / 86400000)
      return d <= (c.diasAviso ?? 7)
    }).length
    setAlertas({
      stock:      b.filter(i => i.cantidad <= i.cantidadMinima).length,
      mantencion: m.filter(x => x.estado === "pendiente").length,
      reparacion: r.filter(x => x.estado === "listo").length,
      arriendo:   arr,
    })
  }, [pathname])

  const badges: Record<string, number> = {
    "/bodega":     alertas.stock,
    "/mantencion": alertas.mantencion,
    "/reparacion": alertas.reparacion,
    "/arriendo":   alertas.arriendo,
  }

  const esAdmin = user?.rol === "admin"
  const visibleNav = nav.filter(item => esAdmin || TECNICO_ROUTES.includes(item.href) || canAccess(user, item.href))
  const ungrouped = visibleNav.filter(i => !i.group)

  // Un solo ítem activo: el de href más específico que coincide con la ruta
  const visibles: NavItem[] = [...visibleNav, ...(esAdmin ? adminNav : [])]
  const activo = visibles
    .filter(i => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

  // Indicador deslizante: se posiciona sobre el enlace activo
  useLayoutEffect(() => {
    function medir() {
      const el = navRef.current?.querySelector<HTMLElement>('[data-act="1"]')
      setInd(el ? { y: el.offsetTop, h: el.offsetHeight } : null)
    }
    medir()
    const t = setTimeout(medir, 420) // tras la animación de colapso
    window.addEventListener("resize", medir)
    return () => { clearTimeout(t); window.removeEventListener("resize", medir) }
  }, [activo, collapsed, esAdmin, user, open])

  function handleLogout() {
    logout()
    onClose()
    router.push("/login")
  }

  function showTip(e: React.SyntheticEvent<HTMLElement>, label: string) {
    if (!collapsed || window.innerWidth <= 900) return
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ label, top: r.top + r.height / 2, left: r.right + 10 })
  }

  function renderLink({ href, label, icon: Icon }: NavItem) {
    const act = href === activo
    const badge = badges[href]
    return (
      <Link
        key={href}
        href={href}
        onClick={onClose}
        data-act={act ? "1" : undefined}
        aria-current={act ? "page" : undefined}
        className={"sb-link" + (act ? " act" : "") + (href === "/instalacion" ? " feat" : "")}
        onMouseEnter={e => showTip(e, label)}
        onFocus={e => showTip(e, label)}
        onMouseLeave={() => setTip(null)}
        onBlur={() => setTip(null)}
      >
        <Icon size={18} strokeWidth={act ? 2.2 : 1.9} />
        <span className="lb">{label}</span>
        {badge != null && badge > 0 && <span className="bd">{badge}</span>}
      </Link>
    )
  }

  return (
    <>
      <div className={"sb-scrim" + (open ? " on" : "")} onClick={onClose} aria-hidden="true" />

      <aside
        className={"sb" + (collapsed ? " col" : "") + (open ? " open" : "")}
        aria-label="Navegación principal"
      >
        <div className="sb-top">
          <Link href="/" className="sb-logo" onClick={onClose} aria-label="Minserco — Panel General">
            <Image src="/logo_minserco.png?v=2" alt="Minserco" width={130} height={88} unoptimized priority />
          </Link>
          <span className="sb-mk" aria-hidden="true">M</span>
          <button
            type="button"
            className="sb-tgl"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
            aria-expanded={!collapsed}
          >
            <ChevronsLeft size={16} />
          </button>
        </div>

        <nav ref={navRef} className="sb-nav">
          {ind && (
            <span className="sb-ind" style={{ transform: `translateY(${ind.y}px)`, height: ind.h }} aria-hidden="true" />
          )}

          {ungrouped.map(renderLink)}

          {groups.map(group => {
            const items = visibleNav.filter(i => i.group === group)
            if (!items.length) return null
            return (
              <div key={group}>
                <div className="sb-gl">{group}</div>
                {items.map(renderLink)}
              </div>
            )
          })}

          {esAdmin && (
            <div>
              <div className="sb-gl">Admin</div>
              {adminNav.map(renderLink)}
            </div>
          )}
        </nav>

        {user && (
          <div className="sb-usr">
            <div className="sb-av" aria-hidden="true">{user.nombre.charAt(0).toUpperCase()}</div>
            <div className="sb-who">
              <b>{user.nombre}</b>
              <small>{esAdmin ? "Administrador" : "Técnico"}</small>
            </div>
            <button type="button" className="sb-ib" onClick={handleLogout} title="Cerrar sesión" aria-label="Cerrar sesión">
              <LogOut size={17} />
            </button>
          </div>
        )}
      </aside>

      {tip && (
        <div
          className="sb-tip on"
          style={{ top: tip.top, left: tip.left, transform: "translateY(-50%)" }}
          role="tooltip"
        >
          {tip.label}
        </div>
      )}
    </>
  )
}
