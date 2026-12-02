import {
  Wrench, Factory, Settings, Package, Ship,
  LayoutDashboard, KeyRound, Activity, Users,
  FileText, ClipboardList, Calendar,
  Building2, Receipt, ClipboardCheck, Wallet,
  FolderOpen, CalendarClock, MapPin, Gavel, Radio, ListTodo, Droplets,
  ShoppingCart, ShieldCheck, Clock,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: React.ElementType
  group?: string
  desc?: string
}

export const nav: NavItem[] = [
  { href: "/",            label: "Panel General",     icon: LayoutDashboard, desc: "Resumen operacional" },
  { href: "/actividad",   label: "Actividad",          icon: Activity,        desc: "Historial de eventos" },
  { href: "/mantencion",  label: "Mantención",   icon: Wrench,        group: "Operaciones", desc: "Preventiva y correctiva" },
  { href: "/equipos",     label: "Equipos",            icon: Package,       group: "Operaciones", desc: "Registro de equipos" },
  { href: "/fabricacion", label: "Fabricación",  icon: Factory,       group: "Operaciones", desc: "Proyectos de fabricación" },
  { href: "/reparacion",  label: "Reparación",   icon: Settings,      group: "Operaciones", desc: "Equipos en reparación" },
  { href: "/clientes",    label: "Equipos en Terreno", icon: Users,    group: "Terreno",    desc: "Equipos y garantías" },
  { href: "/instalacion", label: "Instalación",        icon: Droplets,      group: "Terreno",    desc: "Cálculo de nebulización" },
  { href: "/ordenes",     label: "Órdenes de Trabajo", icon: ClipboardList, group: "Terreno", desc: "OTs y seguimiento" },
  { href: "/nodos",       label: "Nodos",              icon: Radio,         group: "Terreno", desc: "Servicio SIM de equipos" },
  { href: "/cotizaciones",label: "Cotizaciones",      icon: FileText,  group: "Comercial",  desc: "Presupuestos y propuestas" },
  { href: "/arriendo",    label: "Arriendo",           icon: KeyRound,  group: "Comercial",  desc: "Contratos y vencimientos" },
  { href: "/bodega",      label: "Control Bodega",     icon: Package,   group: "Logística",  desc: "Inventario y stock" },
  { href: "/solicitudes", label: "Solicitudes",        icon: ShoppingCart, group: "Logística", desc: "Materiales, insumos y EPP" },
  { href: "/importacion", label: "Importación",  icon: Ship,          group: "Logística",  desc: "Despachos y estado" },
  { href: "/calendario",  label: "Calendario",         icon: Calendar,  group: "Logística",  desc: "Planificación" },
  { href: "/proveedores", label: "Proveedores",        icon: Building2, group: "Logística",  desc: "Gestión de proveedores" },
  { href: "/gastos",           label: "Rendición de Gastos",  icon: Receipt,       group: "Documentos", desc: "Gastos y aprobaciones" },
  { href: "/informes-entrega", label: "Informes de Entrega",  icon: ClipboardCheck,group: "Documentos", desc: "Entrega de equipos" },
  { href: "/documentos",   label: "Presentación de Documentos", icon: FolderOpen,    group: "Administrativo", desc: "Documentos y presentaciones" },
  { href: "/reuniones",    label: "Agenda de Reuniones", icon: CalendarClock, group: "Administrativo", desc: "Reuniones y actas" },
  { href: "/visitas",      label: "Agenda de Visitas Técnicas", icon: MapPin,        group: "Administrativo", desc: "Visitas a terreno" },
  { href: "/licitaciones", label: "Licitaciones",       icon: Gavel,         group: "Administrativo", desc: "Propuestas y adjudicaciones" },
  { href: "/tareas",       label: "Tareas",             icon: ListTodo,      group: "Administrativo", desc: "Tareas administrativas" },
  { href: "/pagos",        label: "Pagos",              icon: Wallet,        group: "Comercial",     desc: "Pagos y vencimientos" },
]

export const TECNICO_ROUTES = ["/", "/mantencion", "/equipos", "/reparacion", "/clientes", "/ordenes", "/gastos", "/informes-entrega", "/solicitudes"]

export const groups = ["Operaciones", "Terreno", "Comercial", "Logística", "Documentos", "Administrativo"]


export const adminNav: NavItem[] = [
  { href: "/admin/usuarios",   label: "Gestión de Usuarios", icon: ShieldCheck, group: "Admin", desc: "Usuarios y permisos" },
  { href: "/admin/asistencia", label: "Reloj de Asistencia", icon: Clock,       group: "Admin", desc: "Hora de ingreso e historial" },
]

/** Item de navegación que corresponde a la ruta actual (null si ninguno). */
export function itemActivo(pathname: string): NavItem | null {
  const todos = [...nav, ...adminNav]
  return todos.find(i => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href))) ?? null
}
