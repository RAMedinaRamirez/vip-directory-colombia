"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { productos, type IdProducto, type TipoProducto } from "@/data/creditos";
import TarjetasVisibilidad from "@/components/TarjetasVisibilidad";
import { AVISO_ACTIVACION } from "@/data/legal";
import { formatoCOP } from "@/lib/slug";

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });

/** Panel de compra de visibilidad con el saldo: portada, estados, Premium y VIP. */
export default function Creditos({ saldo, vigencias, lateral }: { saldo: number; vigencias: Record<TipoProducto, string>; lateral?: React.ReactNode }) {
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
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-champagne/50 bg-gradient-to-b from-champagne/10 to-carbon p-5">
          <div>
            <p className="font-label text-xs tracking-widest text-niebla uppercase">Saldo de tu cuenta</p>
            <p className="mt-1 font-display text-5xl text-champagne">{formatoCOP(saldo)}</p>
            <p className="mt-2 text-sm text-niebla">Úsalo abajo para aparecer en más lugares. Si se te acaba, recarga cuando quieras.</p>
          </div>
          <Link href="/mi-perfil/recargar" className="boton self-start">Recargar cuenta</Link>
        </div>
        {lateral}
      </div>

      {mensaje && (
        <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${mensaje.ok ? "border border-champagne/40 bg-champagne/10" : "border border-red-400/40 bg-red-400/10 text-red-200"}`}>
          {mensaje.texto}
        </p>
      )}

      <ol className="mt-5 grid gap-2 text-sm text-niebla sm:grid-cols-3">
        {["Elige el servicio y cuánto tiempo", "Toca «Comprar» y confirma", "Se activa al instante y se descuenta de tu saldo"].map((t, i) => (
          <li key={t} className="flex items-center gap-2.5 rounded-xl border border-grafito bg-carbon/60 px-3 py-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-champagne font-label text-xs text-onix">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>

      <TarjetasVisibilidad
        className="mt-7 grid gap-5 sm:grid-cols-2"
        saldo={saldo}
        vigencias={vigencias}
        ocupado={enviando}
        alComprar={(id) => { setElegido(id); setMensaje(null); }}
      />

      {producto && (
        <div className="sticky bottom-3 z-[35] mt-4 flex flex-col gap-3 rounded-xl border border-champagne/60 bg-onix/95 p-4 shadow-2xl shadow-black backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          {saldo >= producto.precio ? (
            <p className="text-sm">
              Comprar <strong className="text-champagne">{producto.nombre}</strong> por {formatoCOP(producto.precio)}. Te quedarán {formatoCOP(saldo - producto.precio)}.
              <span className="mt-1 block text-xs text-niebla">{AVISO_ACTIVACION}</span>
            </p>
          ) : (
            <p className="text-sm">
              Te faltan <strong className="text-champagne">{formatoCOP(producto.precio - saldo)}</strong> para comprar {producto.nombre}. Recarga tu cuenta para continuar.
            </p>
          )}
          <div className="flex shrink-0 gap-2">
            <button type="button" className="boton-linea" disabled={enviando} onClick={() => setElegido(null)}>Cancelar</button>
            {saldo >= producto.precio ? (
              <button type="button" className="boton" disabled={enviando} onClick={confirmar}>{enviando ? "Comprando…" : "Confirmar compra"}</button>
            ) : (
              <Link href="/mi-perfil/recargar" className="boton">Recargar cuenta</Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
