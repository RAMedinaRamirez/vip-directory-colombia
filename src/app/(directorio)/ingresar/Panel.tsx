"use client";

import Link from "next/link";
import { useState } from "react";
import FotoMarcador from "@/components/FotoMarcador";
import { planes } from "@/data/pagos";
import { textoEstado, usePagos } from "@/lib/pagosStore";
import { formatoCOP } from "@/lib/slug";

const visitas = [42, 58, 51, 77, 69, 94, 88, 110, 96, 124, 131, 118, 142, 156];

export default function Panel() {
  const [sesion, setSesion] = useState(false);
  const [recuperar, setRecuperar] = useState(false);
  const [pausado, setPausado] = useState(false);
  const max = Math.max(...visitas);
  const misPagos = usePagos().filter((p) => p.perfilSlug === "valentina-rossi");
  const activo = misPagos.find((p) => p.estado === "confirmado");
  const textoPlan = activo ? `${planes.find((x) => x.id === activo.plan)?.nombre} · hasta ${activo.vigenteHasta}` : "Gratuito";

  if (!sesion) {
    return (
      <div className="mx-auto max-w-md px-5 pt-16">
        <h1 className="font-display text-4xl">{recuperar ? "Recuperar contraseña" : "Ingresar"}</h1>
        <p className="mt-2 text-niebla">{recuperar ? "Te enviaremos un enlace a tu correo." : "Accede a tu panel para administrar tu perfil."}</p>
        <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (recuperar) setRecuperar(false); else setSesion(true); }}>
          <div>
            <label htmlFor="em" className="etiqueta">Correo electrónico</label>
            <input id="em" type="email" required className="campo" defaultValue="valentina@ejemplo.co" />
          </div>
          {!recuperar && (
            <div>
              <label htmlFor="pw" className="etiqueta">Contraseña</label>
              <input id="pw" type="password" required className="campo" defaultValue="prototipo" />
            </div>
          )}
          <button type="submit" className="boton w-full">{recuperar ? "Enviar enlace" : "Ingresar"}</button>
        </form>
        <div className="mt-5 flex justify-between text-sm">
          <button type="button" className="text-champagne hover:underline" onClick={() => setRecuperar(!recuperar)}>{recuperar ? "Volver" : "¿Olvidaste tu contraseña?"}</button>
          <Link href="/registro" className="text-niebla hover:text-marfil">Crear perfil</Link>
        </div>
        <p className="mt-8 text-center text-xs text-niebla">Prototipo: cualquier dato entra a un panel de ejemplo.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FotoMarcador tono={30} nombre="Valentina Rossi" className="h-16 w-16 rounded-full" />
          <div>
            <p className="font-label text-xs tracking-widest text-niebla uppercase">Panel de modelo</p>
            <h1 className="font-display text-3xl">Valentina Rossi</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/modelos/valentina-rossi" className="boton-linea">Ver mi perfil</Link>
          <button type="button" className="boton-linea" onClick={() => setSesion(false)}>Salir</button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Estado", pausado ? "Pausado" : "Publicado"],
          ["Plan", textoPlan],
          ["Visitas · 14 días", visitas.reduce((a, b) => a + b, 0).toLocaleString("es-CO")],
          ["Clics en contacto", "312"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-grafito bg-carbon p-5">
            <p className="font-label text-xs tracking-widest text-niebla uppercase">{k}</p>
            <p className="mt-2 font-display text-2xl text-champagne-claro">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-grafito bg-carbon p-6">
          <h2 className="font-display text-2xl">Visitas a tu perfil sube 23 % esta semana</h2>
          <div className="mt-6 flex h-48 items-end gap-1.5" role="img" aria-label="Visitas diarias de los últimos 14 días">
            {visitas.map((v, i) => (
              <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-oro to-champagne" style={{ height: `${(v / max) * 100}%` }} title={`${v} visitas`} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-niebla"><span>Hace 14 días</span><span>Hoy</span></div>
        </section>
        <section className="rounded-2xl border border-grafito bg-carbon p-6">
          <h2 className="font-display text-2xl">Acciones</h2>
          <ul className="mt-4 divide-y divide-grafito">
            {[
              ["Editar perfil", "/registro"],
              ["Administrar galería", "/registro"],
              ["Comprar o renovar plan", "/planes"],
              ["Historial de pagos", "#pagos"],
            ].map(([t, h]) => (
              <li key={t}><Link href={h} className="flex min-h-12 items-center justify-between hover:text-champagne">{t}<span>→</span></Link></li>
            ))}
            <li>
              <button type="button" className="flex min-h-12 w-full items-center justify-between hover:text-champagne" onClick={() => setPausado(!pausado)}>
                {pausado ? "Reactivar perfil" : "Pausar perfil"}<span>{pausado ? "▶" : "❚❚"}</span>
              </button>
            </li>
            <li><Link href="/ayuda#eliminacion" className="flex min-h-12 items-center justify-between text-red-300/90 hover:text-red-200">Desactivar o eliminar mis datos<span>→</span></Link></li>
          </ul>
        </section>
      </div>

      <section id="pagos" className="mt-6 rounded-2xl border border-grafito bg-carbon p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Mis pagos</h2>
          <Link href="/planes" className="boton-linea">Comprar o renovar</Link>
        </div>
        {misPagos.length === 0 ? (
          <p className="mt-4 text-niebla">Aún no tienes pagos.</p>
        ) : (
          <ul className="mt-4 divide-y divide-grafito">
            {misPagos.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="font-label text-xs tracking-widest text-niebla uppercase">{p.referencia} · {p.bancoOrigen}</p>
                  <p className="mt-0.5">Plan {planes.find((x) => x.id === p.plan)?.nombre} · {p.meses} {p.meses === 1 ? "mes" : "meses"} · <span className="whitespace-nowrap">{formatoCOP(p.monto)}</span></p>
                  {p.motivoRechazo && <p className="mt-1 text-sm text-red-300">Motivo: {p.motivoRechazo}</p>}
                  {p.vigenteHasta && <p className="mt-1 text-sm text-niebla">Activo hasta el {p.vigenteHasta}</p>}
                </div>
                <span className={`rounded-full border px-3 py-1 font-label text-xs ${p.estado === "confirmado" ? "border-emerald-400/50 text-emerald-300" : p.estado === "rechazado" ? "border-red-400/50 text-red-300" : "border-champagne/60 text-champagne"}`}>
                  {textoEstado[p.estado]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
