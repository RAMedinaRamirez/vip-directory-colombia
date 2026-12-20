"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { productos, type IdProducto } from "@/data/creditos";
import { formatoCOP } from "@/lib/slug";

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });

/** Saldo de créditos y canje por estados, Premium o VIP. */
export default function Creditos({ saldo, vigencias }: { saldo: number; vigencias: { estado: string; premium: string; vip: string } }) {
  const router = useRouter();
  const [elegido, setElegido] = useState<IdProducto | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const producto = productos.find((p) => p.id === elegido);

  async function confirmar() {
    if (!producto) return;
    setEnviando(true);
    setMensaje(null);
    try {
      const res = await fetch("/api/cuenta/creditos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ producto: producto.id }),
      });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.error ?? "No se pudo completar.");
      setMensaje({ ok: true, texto: `Listo: ${producto.nombre} activo hasta el ${fecha(datos.hasta)}.` });
      setElegido(null);
      router.refresh();
    } catch (e) {
      setMensaje({ ok: false, texto: e instanceof Error ? e.message : "No se pudo completar." });
    } finally {
      setEnviando(false);
    }
  }

  const activos = [
    vigencias.estado && `Estado en portada hasta el ${fecha(vigencias.estado)}`,
    vigencias.vip && `VIP hasta el ${fecha(vigencias.vip)}`,
    vigencias.premium && `Premium hasta el ${fecha(vigencias.premium)}`,
  ].filter(Boolean) as string[];

  return (
    <div id="creditos" className="mt-4 scroll-mt-24 rounded-2xl border border-champagne/50 bg-gradient-to-b from-champagne/10 to-carbon p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-label text-xs tracking-widest text-niebla uppercase">Tus créditos publicitarios</p>
          <p className="mt-1 font-display text-4xl text-champagne">{formatoCOP(saldo)}</p>
        </div>
        <p className="max-w-xs text-xs text-niebla">Saldo para publicidad de tu perfil. No es dinero: no se retira ni se transfiere.</p>
      </div>

      {activos.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm text-champagne-claro">
          {activos.map((a) => <li key={a}>◆ {a}</li>)}
        </ul>
      )}

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {productos.map((p) => {
          const alcanza = saldo >= p.precio;
          const activo = elegido === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={!alcanza || enviando}
              onClick={() => { setElegido(activo ? null : p.id); setMensaje(null); }}
              aria-pressed={activo}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                activo ? "border-champagne bg-champagne/10" : "border-grafito bg-onix/60 hover:border-champagne/60"
              }`}
            >
              <span className="min-w-0">
                <span className="block font-display text-lg">{p.nombre}</span>
                <span className="block text-xs text-niebla">{p.detalle}</span>
              </span>
              <span className="shrink-0 font-label text-sm text-champagne">{formatoCOP(p.precio)}</span>
            </button>
          );
        })}
      </div>

      {producto && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-champagne/40 bg-onix p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            Usar <strong className="text-champagne">{formatoCOP(producto.precio)}</strong> en {producto.nombre}. Te quedarán{" "}
            {formatoCOP(saldo - producto.precio)}.
          </p>
          <button type="button" className="boton shrink-0" disabled={enviando} onClick={confirmar}>
            {enviando ? "Activando…" : "Confirmar"}
          </button>
        </div>
      )}

      {mensaje && (
        <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${mensaje.ok ? "border border-champagne/40 bg-champagne/10" : "border border-red-400/40 bg-red-400/10 text-red-200"}`}>
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}
