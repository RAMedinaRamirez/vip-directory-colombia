"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { grupos, productos, productosDe, textoDuracion, type IdProducto, type TipoProducto } from "@/data/creditos";
import { formatoCOP } from "@/lib/slug";

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });

const iconos: Record<TipoProducto, React.ReactNode> = {
  portada: <path d="M3 4h18v6H3zM3 13h8v7H3zM13 13h8v7h-8z" />,
  estado: <circle cx="12" cy="12" r="8" />,
  premium: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  vip: <path d="M12 2.5l7 6-7 13-7-13zM5 8.5h14" />,
};

/** Panel de compra de visibilidad con créditos: portada, estados, Premium y VIP. */
export default function Creditos({ saldo, vigencias }: { saldo: number; vigencias: Record<TipoProducto, string> }) {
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

  return (
    <div id="creditos" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-champagne/50 bg-gradient-to-b from-champagne/10 to-carbon p-5">
        <div>
          <p className="font-label text-xs tracking-widest text-niebla uppercase">Tus créditos publicitarios</p>
          <p className="mt-1 font-display text-4xl text-champagne">{formatoCOP(saldo)}</p>
        </div>
        <p className="max-w-xs text-xs text-niebla">Saldo para publicidad de tu perfil. No es dinero: no se retira ni se transfiere.</p>
      </div>

      {mensaje && (
        <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${mensaje.ok ? "border border-champagne/40 bg-champagne/10" : "border border-red-400/40 bg-red-400/10 text-red-200"}`}>
          {mensaje.texto}
        </p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {grupos.map((g) => {
          const activo = vigencias[g.tipo];
          return (
            <section key={g.tipo} className={`flex flex-col rounded-2xl border p-5 ${g.tipo === "vip" ? "border-champagne bg-gradient-to-b from-champagne/10 to-carbon" : "border-grafito bg-carbon"}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">{iconos[g.tipo]}</svg>
                </span>
                <div className="min-w-0">
                  <p className="font-label text-[11px] tracking-widest text-champagne uppercase">{g.gancho}</p>
                  <h3 className="font-display text-2xl leading-tight">{g.titulo}</h3>
                </div>
              </div>
              <p className="mt-2 text-sm text-niebla">{g.detalle}</p>
              {activo && <p className="mt-2 text-xs text-champagne-claro">◆ Activo hasta el {fecha(activo)}. Si compras más, se suma.</p>}
              <div className="mt-4 grid flex-1 content-end gap-2">
                {productosDe(g.tipo).map((p) => {
                  const marcado = elegido === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={saldo < p.precio || enviando}
                      onClick={() => { setElegido(marcado ? null : p.id); setMensaje(null); }}
                      aria-pressed={marcado}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        marcado ? "border-champagne bg-champagne/15" : "border-grafito bg-onix/60 hover:border-champagne/60"
                      }`}
                    >
                      <span className="text-sm">{textoDuracion(p.dias)}</span>
                      <span className="font-label text-sm text-champagne">{formatoCOP(p.precio)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {producto && (
        <div className="sticky bottom-3 z-10 mt-4 flex flex-col gap-3 rounded-xl border border-champagne/60 bg-onix/95 p-4 shadow-2xl shadow-black backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            Usar <strong className="text-champagne">{formatoCOP(producto.precio)}</strong> en {producto.nombre}. Te quedarán {formatoCOP(saldo - producto.precio)}.
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="boton-linea" disabled={enviando} onClick={() => setElegido(null)}>Cancelar</button>
            <button type="button" className="boton" disabled={enviando} onClick={confirmar}>{enviando ? "Activando…" : "Confirmar"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
