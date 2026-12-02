"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth"
import { getSupabase } from "@/lib/supabase"
import Image from "next/image"
import { Lock, Mail, AlertCircle, Eye, EyeOff, Shield, Cpu, BarChart3, ArrowLeft, CheckCircle2 } from "lucide-react"

const features = [
  { icon: Shield,    label: "Trazabilidad completa",   desc: "Registro auditado de cada acción operacional" },
  { icon: Cpu,       label: "Gestión en tiempo real",  desc: "Estado actualizado de equipos, técnicos y stock" },
  { icon: BarChart3, label: "Reportes y KPIs",         desc: "Dashboards operacionales para toma de decisiones" },
]

type Vista = "login" | "recuperar"

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [vista, setVista] = useState<Vista>("login")

  // Login
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  // Recuperar contraseña
  const [emailRecuperar, setEmailRecuperar] = useState("")
  const [enviado, setEnviado] = useState(false)
  const [errorRecuperar, setErrorRecuperar] = useState("")
  const [loadingRecuperar, setLoadingRecuperar] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const { ok, error: err } = await login(email.trim(), password)
      if (ok) router.push("/")
      else setError(err ?? "Credenciales incorrectas o usuario inactivo.")
    } catch {
      setError("Error inesperado. Intenta nuevamente.")
    } finally {
      setLoading(false)
    }
  }

  async function handleRecuperar(e: React.FormEvent) {
    e.preventDefault()
    setErrorRecuperar("")
    if (!emailRecuperar.trim()) { setErrorRecuperar("Ingresa tu correo electrónico."); return }
    setLoadingRecuperar(true)
    const { error: err } = await getSupabase().auth.resetPasswordForEmail(emailRecuperar.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoadingRecuperar(false)
    if (err) setErrorRecuperar(err.message)
    else setEnviado(true)
  }

  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    // Respeta "reducir movimiento": el video queda detenido en el primer cuadro
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) videoRef.current?.pause()
  }, [])

  // Brillo especular que sigue al cursor sobre el cristal
  function glassMove(e: React.PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--mx", e.clientX - r.left + "px")
    e.currentTarget.style.setProperty("--my", e.clientY - r.top + "px")
  }

  return (
    <div className="lgn">
      <video ref={videoRef} className="lgn-vid" autoPlay muted loop playsInline preload="auto"
        poster="/login/poster.jpg" aria-hidden="true">
        <source src="/login/bg.webm" type="video/webm" />
        <source src="/login/bg.mp4" type="video/mp4" />
      </video>
      <div className="lgn-shade" />

      {/* Panel izquierdo */}
      <div className="lgn-l">
        <div className="lgn-chip rv" style={{ ["--i" as string]: 0 }}>
          <Image src="/logo_minserco.png?v=2" alt="Minserco" width={260} height={88} priority unoptimized />
        </div>
        <div className="lgn-hero glass-liquid glass-lift rv" style={{ ["--i" as string]: 1 }} onPointerMove={glassMove}>
          <h1>Control total de mantenimiento y operaciones</h1>
          <p>Una sola plataforma para equipos, técnicos, stock y reportes.</p>
        </div>
        <div className="lgn-feat">
          {features.map(({ icon: Icon, label, desc }, i) => (
            <div key={label} className="glass-liquid glass-lift rv" style={{ ["--i" as string]: i + 2 }} onPointerMove={glassMove}>
              <span className="lgn-ico"><Icon size={19} /></span>
              <div><b>{label}</b><small>{desc}</small></div>
            </div>
          ))}
        </div>
        <p className="lgn-foot">© 2026 Minserco SpA · Sistema interno · Acceso restringido</p>
      </div>

      {/* Tarjeta de acceso */}
      <div className="lgn-r">
        <div className="lgn-card glass-liquid rv" style={{ ["--i" as string]: 2 }} onPointerMove={glassMove}>
          <div className="lgn-mlogo">
            <Image src="/logo_minserco.png?v=2" alt="Minserco" width={180} height={60} priority unoptimized />
          </div>

          {/* ── Vista Login ── */}
          {vista === "login" && (
            <>
              <h2>Bienvenido</h2>
              <p className="d">Ingresa tus credenciales para acceder al sistema.</p>

              <form onSubmit={handleSubmit}>
                <div className="lgn-fld">
                  <label htmlFor="lg-email">Correo electrónico</label>
                  <div className="lgn-inp">
                    <Mail size={16} />
                    <input id="lg-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="usuario@minserco.cl" required autoComplete="email" />
                  </div>
                </div>

                <div className="lgn-fld">
                  <label htmlFor="lg-pass">Contraseña</label>
                  <div className="lgn-inp">
                    <Lock size={16} />
                    <input id="lg-pass" type={showPass ? "text" : "password"} value={password} className="has-eye"
                      onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                      required autoComplete="current-password" />
                    <button type="button" className="lgn-eye" onClick={() => setShowPass(v => !v)}
                      aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}>
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end" style={{ margin: "-4px 0 18px" }}>
                  <button type="button" className="lgn-lnk" onClick={() => { setVista("recuperar"); setError("") }}>
                    ¿Olvidó su contraseña?
                  </button>
                </div>

                {error && (
                  <div className="lgn-err" role="alert">
                    <AlertCircle size={15} className="shrink-0" />{error}
                  </div>
                )}

                <button type="submit" disabled={loading} className="lgn-btn">
                  {loading ? (<><span className="lgn-sp" />Ingresando…</>) : "Ingresar al Sistema"}
                </button>
              </form>
            </>
          )}

          {/* ── Vista Recuperar contraseña ── */}
          {vista === "recuperar" && (
            <>
              <button type="button" className="lgn-back"
                onClick={() => { setVista("login"); setEnviado(false); setErrorRecuperar("") }}>
                <ArrowLeft size={14} /> Volver al inicio de sesión
              </button>

              {!enviado ? (
                <>
                  <h2>Recuperar contraseña</h2>
                  <p className="d">
                    Ingresa tu correo registrado y te enviaremos un enlace para restablecer tu contraseña.
                  </p>

                  <form onSubmit={handleRecuperar}>
                    <div className="lgn-fld">
                      <label htmlFor="lg-rec">Correo electrónico</label>
                      <div className="lgn-inp">
                        <Mail size={16} />
                        <input id="lg-rec" type="email" value={emailRecuperar} onChange={e => setEmailRecuperar(e.target.value)}
                          placeholder="usuario@minserco.cl" required autoComplete="email" />
                      </div>
                    </div>

                    {errorRecuperar && (
                      <div className="lgn-err" role="alert">
                        <AlertCircle size={15} className="shrink-0" />{errorRecuperar}
                      </div>
                    )}

                    <button type="submit" disabled={loadingRecuperar} className="lgn-btn">
                      {loadingRecuperar ? (<><span className="lgn-sp" />Enviando…</>) : "Enviar enlace de recuperación"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center" style={{ padding: "8px 0" }}>
                  <div className="lgn-ok"><CheckCircle2 size={30} color="#fff" /></div>
                  <h2>Correo enviado</h2>
                  <p className="d" style={{ marginBottom: 20 }}>
                    Revisá tu bandeja de entrada en <strong>{emailRecuperar}</strong>. El enlace expira en 1 hora.
                  </p>
                  <button type="button" className="lgn-lnk" onClick={() => { setVista("login"); setEnviado(false) }}>
                    Volver al inicio de sesión
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
