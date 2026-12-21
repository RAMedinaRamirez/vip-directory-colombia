"use client";

import Link from "next/link";
import { useState } from "react";
import { ahorro, grupos, precioDia, productos, productosDe, textoDuracion, type Grupo, type IdProducto, type TipoProducto } from "@/data/creditos";
import { formatoCOP } from "@/lib/slug";
import VistaPreviaAnuncio from "./VistaPreviaAnuncio";

const iconos: Record<TipoProducto, React.ReactNode> = {
  portada: <path d="M3 4h18v6H3zM3 13h8v7H3zM13 13h8v7h-8z" />,
  estado: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="5" /></>,
  premium: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  vip: <path d="M12 2.5l7 6-7 13-7-13zM5 8.5h14" />,
};

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "long", timeZone: "America/Bogota" });

interface Props {
  /** Saldo de la modelo. Sin saldo (página pública) los botones llevan a «Mi perfil». */
  saldo?: number;
  vigencias?: Partial<Record<TipoProducto, string>>;
  /** Al tocar «Comprar» en «Mi perfil». */
  alComprar?: (id: IdProducto) => void;
  ocupado?: boolean;
  /** Clases de la cuadrícula. */
  className?: string;
}

/**
 * Tarjetas de los servicios de visibilidad, pensadas para entenderse de un vistazo:
 * qué obtienes, cuánto tiempo, cuánto cuesta y un solo botón para comprar.
 */
export default function TarjetasVisibilidad({ saldo, vigencias = {}, alComprar, ocupado, className = "grid gap-4 sm:grid-cols-2" }: Props) {
  return (
    <div className={className}>
      {grupos.map((g) => (
        <Tarjeta key={g.tipo} grupo={g} saldo={saldo} activo={vigencias[g.tipo]} alComprar={alComprar} ocupado={ocupado} />
      ))}
    </div>
  );
}

function Tarjeta({ grupo: g, saldo, activo, alComprar, ocupado }: { grupo: Grupo; saldo?: number; activo?: string; alComprar?: (id: IdProducto) => void; ocupado?: boolean }) {
  const [id, setId] = useState<IdProducto>(g.porDefecto);
  const opciones = productosDe(g.tipo);
  const p = productos.find((x) => x.id === id)!;
  const pct = ahorro(p);
  const alcanza = saldo === undefined || saldo >= p.precio;

  return (
    <section
      className={`relative flex flex-col rounded-2xl border p-5 sm:p-6 ${g.recomendado ? "border-champagne bg-gradient-to-b from-champagne/15 to-carbon shadow-lg shadow-champagne/5" : "border-grafito bg-carbon"}`}
      aria-labelledby={`srv-${g.tipo}`}
    >
      {g.recomendado && (
        <span className="absolute -top-3 left-5 rounded-full bg-champagne px-3 py-1 font-label text-[11px] tracking-widest text-onix uppercase">
          Recomendado · Más visitas
        </span>
      )}

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-champagne/15 text-champagne">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">{iconos[g.tipo]}</svg>
        </span>
        <div className="min-w-0">
          <h3 id={`srv-${g.tipo}`} className="font-display text-2xl leading-tight">{g.titulo}</h3>
          <p className="font-label text-[11px] tracking-widest text-champagne uppercase">{g.gancho}</p>
        </div>
      </div>

      <VistaPreviaAnuncio tipo={g.tipo} />

      <ul className="mt-4 space-y-2 text-[15px] leading-snug">
        {g.beneficios.map((b) => (
          <li key={b} className="flex gap-2.5">
            <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-champagne" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
            <span>{b}</span>
          </li>
        ))}
      </ul>

      {activo && (
        <p className="mt-3 rounded-lg bg-champagne/10 px-3 py-2 text-xs text-champagne-claro">
          ◆ Lo tienes activo hasta el {fecha(activo)}. Si compras más, se suma.
        </p>
      )}

      <div className="mt-auto pt-5">
        <p className="mb-2 font-label text-xs tracking-widest text-niebla uppercase" id={`dur-${g.tipo}`}>¿Por cuánto tiempo?</p>
        <div role="radiogroup" aria-labelledby={`dur-${g.tipo}`} className="grid gap-1.5 rounded-xl bg-onix/70 p-1" style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}>
          {opciones.map((o) => {
            const marcado = o.id === id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={marcado}
                onClick={() => setId(o.id)}
                className={`min-h-11 rounded-lg px-2 font-label text-sm transition ${marcado ? "bg-champagne text-onix" : "text-niebla hover:bg-grafito hover:text-marfil"}`}
              >
                {textoDuracion(o.dias)}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-4xl leading-none text-champagne">{formatoCOP(p.precio)}</p>
            <p className="mt-1.5 text-sm text-niebla">
              {p.dias > 1 ? `≈ ${formatoCOP(precioDia(p))} por día` : "por 24 horas"}
            </p>
          </div>
          {pct > 0 && (
            <span className="mb-1 shrink-0 rounded-full border border-champagne/50 px-2.5 py-1 font-label text-[11px] tracking-wider text-champagne uppercase">
              Ahorras {pct} %
            </span>
          )}
        </div>

        {alComprar ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => alComprar(p.id)}
            className={`mt-4 w-full ${alcanza ? "boton" : "boton-linea"}`}
          >
            Comprar {textoDuracion(p.dias)} · {formatoCOP(p.precio)}
          </button>
        ) : (
          <Link href="/mi-perfil#creditos" className={`mt-4 w-full ${g.recomendado ? "boton" : "boton-linea"}`}>
            Comprar
          </Link>
        )}
        {saldo !== undefined && !alcanza && (
          <p className="mt-2 text-center text-xs text-niebla">Te faltan {formatoCOP(p.precio - saldo)}. Puedes recargar tu cuenta.</p>
        )}
      </div>
    </section>
  );
}
