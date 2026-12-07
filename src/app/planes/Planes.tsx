"use client";

import Link from "next/link";
import { useState } from "react";
import { formatoCOP } from "@/lib/slug";

/** Precios DE EJEMPLO. En producción los define el administrador (precio, duración, descuentos, beneficios). */
const planes = [
  { id: "gratuito", nombre: "Gratuito", mensual: 0, beneficios: ["Registro y verificación", "Perfil básico", "Hasta 6 fotografías", "Aparición en resultados normales"] },
  { id: "premium", nombre: "Premium", mensual: 89900, beneficios: ["Mayor visibilidad", "Hasta 15 fotografías y 2 videos", "Distintivo premium", "Posición destacada en resultados", "Estadísticas de visitas"] },
  { id: "vip", nombre: "VIP", mensual: 189900, beneficios: ["Posición preferencial en portada", "Destacado en tu ciudad", "Galería ampliada: 20 fotos y 5 videos", "Estadísticas avanzadas", "Máxima exposición"] },
];
const duraciones = [
  { meses: 1, texto: "1 mes", descuento: 0 },
  { meses: 3, texto: "3 meses", descuento: 0.1 },
  { meses: 6, texto: "6 meses", descuento: 0.2 },
];

export default function Planes() {
  const [dur, setDur] = useState(duraciones[0]);
  const [pago, setPago] = useState<string | null>(null);
  const [estadoPago, setEstadoPago] = useState<"form" | "procesando" | "listo">("form");

  const elegido = planes.find((p) => p.id === pago);
  const total = elegido ? Math.round(elegido.mensual * dur.meses * (1 - dur.descuento)) : 0;

  return (
    <div className="mx-auto max-w-7xl px-5 pt-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Planes de publicidad</p>
        <h1 className="mt-3 font-display text-5xl text-balance">Más visibilidad para tu perfil</h1>
        <p className="mt-4 text-niebla">Precios en pesos colombianos, IVA incluido. Pagas solo la publicidad de tu perfil: no cobramos comisiones ni intermediamos servicios.</p>
      </div>

      <div className="mt-8 flex justify-center gap-2" role="radiogroup" aria-label="Duración">
        {duraciones.map((d) => (
          <button key={d.meses} type="button" role="radio" aria-checked={dur.meses === d.meses} onClick={() => setDur(d)}
            className={`min-h-11 rounded-full border px-5 font-label text-sm transition ${dur.meses === d.meses ? "border-champagne bg-champagne text-onix" : "border-grafito text-niebla hover:text-marfil"}`}>
            {d.texto}{d.descuento ? ` · −${d.descuento * 100} %` : ""}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {planes.map((p) => {
          const precio = Math.round(p.mensual * dur.meses * (1 - dur.descuento));
          const destacado = p.id === "vip";
          return (
            <div key={p.id} className={`flex flex-col rounded-2xl border p-7 ${destacado ? "border-champagne bg-gradient-to-b from-champagne/10 to-carbon" : "border-grafito bg-carbon"}`}>
              <h2 className="font-display text-3xl">{p.nombre}</h2>
              <p className="mt-4 font-display text-4xl text-champagne whitespace-nowrap">{p.mensual ? formatoCOP(precio) : "Gratis"}</p>
              <p className="mt-1 text-sm text-niebla">{p.mensual ? `por ${dur.texto}` : "para siempre"}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.beneficios.map((b) => <li key={b} className="flex gap-2"><span className="text-champagne">◆</span>{b}</li>)}
              </ul>
              {p.mensual ? (
                <button type="button" className={destacado ? "boton mt-8" : "boton-linea mt-8"} onClick={() => { setPago(p.id); setEstadoPago("form"); }}>
                  Elegir {p.nombre}
                </button>
              ) : (
                <Link href="/registro" className="boton-linea mt-8">Crear perfil</Link>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-center text-xs text-niebla">Precios de ejemplo para el prototipo. El administrador podrá cambiarlos.</p>

      {elegido && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-onix/85 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Pago">
          <div className="aparecer w-full max-w-md rounded-2xl border border-grafito bg-carbon p-6">
            {estadoPago === "listo" ? (
              <div className="text-center">
                <p className="font-display text-3xl">Plan {elegido.nombre} activo</p>
                <p className="mt-3 text-niebla">Pago simulado aprobado por {formatoCOP(total)}. Tu perfil subirá de posición en minutos.</p>
                <button type="button" className="boton mt-6" onClick={() => setPago(null)}>Listo</button>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-label text-xs tracking-widest text-niebla uppercase">Resumen</p>
                    <p className="mt-1 font-display text-2xl">Plan {elegido.nombre} · {dur.texto}</p>
                  </div>
                  <button type="button" aria-label="Cerrar" className="h-10 w-10 text-niebla hover:text-marfil" onClick={() => setPago(null)}>✕</button>
                </div>
                <p className="mt-4 font-display text-4xl text-champagne">{formatoCOP(total)}</p>
                <fieldset className="mt-6 space-y-2">
                  <legend className="etiqueta">Medio de pago</legend>
                  {["Tarjeta crédito o débito", "PSE · débito bancario", "Nequi", "Daviplata"].map((m, i) => (
                    <label key={m} className="flex min-h-11 items-center gap-3 rounded-lg border border-grafito px-4">
                      <input type="radio" name="medio" defaultChecked={i === 0} className="accent-champagne" /> {m}
                    </label>
                  ))}
                </fieldset>
                <button type="button" className="boton mt-6 w-full" disabled={estadoPago === "procesando"}
                  onClick={() => { setEstadoPago("procesando"); setTimeout(() => setEstadoPago("listo"), 1600); }}>
                  {estadoPago === "procesando" ? "Procesando…" : `Pagar ${formatoCOP(total)}`}
                </button>
                <p className="mt-3 text-center text-xs text-niebla">Simulado: aún no hay pasarela de pagos conectada.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
