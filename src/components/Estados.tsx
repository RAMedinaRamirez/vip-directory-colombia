"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Estado } from "@/lib/estados";
import FotoMarcador from "./FotoMarcador";
import { InsigniaVerificado } from "./Insignias";

const DURACION_MS = 5000;

/**
 * Fila de círculos tipo «estados» en la portada: los pagados con créditos desde «Mi perfil» y,
 * si faltan, fotos al azar de perfiles publicados (ver armarEstados). Al tocar uno se abre un visor
 * a pantalla completa que lleva a la página de la modelo.
 */
export default function Estados({ estados }: { estados: Estado[] }) {
  const [abierto, setAbierto] = useState<number | null>(null);
  const [vistos, setVistos] = useState<Set<string>>(new Set());
  const [progreso, setProgreso] = useState(0);
  // «Anúnciate aquí» solo para modelos con sesión iniciada y perfil publicado.
  const [esModelo, setEsModelo] = useState(false);

  useEffect(() => {
    let vivo = true;
    fetch("/api/cuenta/estado", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivo && d?.sesion && d.registro === "aprobado") setEsModelo(true); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  const cerrar = useCallback(() => setAbierto(null), []);
  const ir = useCallback(
    (i: number) => {
      if (i < 0 || i >= estados.length) return setAbierto(null);
      const { id } = estados[i];
      setVistos((v) => (v.has(id) ? v : new Set(v).add(id)));
      setProgreso(0);
      setAbierto(i);
    },
    [estados],
  );

  useEffect(() => {
    if (abierto === null) return;
    const inicio = Date.now();
    const t = setInterval(() => {
      const p = (Date.now() - inicio) / DURACION_MS;
      if (p >= 1) {
        clearInterval(t);
        ir(abierto + 1);
      } else setProgreso(p);
    }, 50);
    return () => clearInterval(t);
  }, [abierto, ir]);

  useEffect(() => {
    if (abierto === null) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowRight") ir(abierto + 1);
      if (e.key === "ArrowLeft") ir(Math.max(0, abierto - 1));
    };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, [abierto, cerrar, ir]);

  const estado = abierto !== null ? estados[abierto] : null;
  const actual = estado?.perfil;

  return (
    <>
      <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden" aria-label="Estados">
        {esModelo && (
        <li className="shrink-0">
          <Link href="/mi-perfil#creditos" className="group flex w-[68px] flex-col items-center gap-1.5 sm:w-20">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-champagne/70 bg-carbon text-3xl leading-none text-champagne transition group-hover:bg-champagne/10 sm:h-[72px] sm:w-[72px]">
              +
            </span>
            <span className="w-full text-center text-[11px] leading-tight text-champagne-claro">Anúnciate aquí</span>
          </Link>
        </li>
        )}
        {estados.map(({ id, perfil: p, foto, mini, marcada }, i) => {
          const visto = vistos.has(id);
          return (
            <li key={id} className="shrink-0">
              <button type="button" onClick={() => ir(i)} className="group flex w-[68px] flex-col items-center gap-1.5 sm:w-20" aria-label={`Ver estado de ${p.nombre}`}>
                <span
                  className={`rounded-full p-[2.5px] transition group-hover:scale-105 ${
                    visto ? "bg-grafito" : "bg-[conic-gradient(from_200deg,#8C7347,#E9DCC2,#CBB68A,#8C7347)]"
                  }`}
                >
                  <span className="block rounded-full bg-onix p-[2px]">
                    <FotoMarcador src={foto} mini={mini} marcada={marcada} chica tono={p.tono} nombre={p.nombre} className="h-[56px] w-[56px] rounded-full sm:h-16 sm:w-16" />
                  </span>
                </span>
                <span className={`w-full truncate text-center text-[11px] ${visto ? "text-niebla" : "text-marfil"}`}>{p.nombre.split(" ")[0]}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {estado && actual && abierto !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-onix/95" role="dialog" aria-modal="true" aria-label={`Estado de ${actual.nombre}`}>
          <div className="relative h-full max-h-[100dvh] w-full max-w-[440px] sm:h-[86vh] sm:overflow-hidden sm:rounded-2xl sm:border sm:border-grafito">
            <FotoMarcador src={estado.foto} mini={estado.mini} marcada={estado.marcada} prioridad tono={actual.tono} nombre={actual.nombre} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-onix/80 to-transparent p-3 pb-10">
              <div className="flex gap-1">
                {estados.map((e, i) => (
                  <span key={e.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-marfil/25">
                    <span className="block h-full bg-marfil" style={{ width: `${i < abierto ? 100 : i === abierto ? progreso * 100 : 0}%` }} />
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <Link href={`/modelos/${actual.slug}`} className="min-w-0">
                  <p className="truncate font-display text-xl">{actual.nombre}</p>
                  <p className="text-xs text-niebla">{actual.edad} años · {actual.ciudad}</p>
                </Link>
                <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl text-marfil hover:bg-marfil/10">
                  ✕
                </button>
              </div>
            </div>
            <button type="button" aria-label="Estado anterior" className="absolute top-24 bottom-28 left-0 w-1/3" onClick={() => ir(Math.max(0, abierto - 1))} />
            <button type="button" aria-label="Siguiente estado" className="absolute top-24 right-0 bottom-28 w-2/3" onClick={() => ir(abierto + 1)} />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 bg-gradient-to-t from-onix via-onix/70 to-transparent p-5 pt-16">
              <InsigniaVerificado verificado={actual.verificado} />
              <Link href={`/modelos/${actual.slug}`} className="boton w-full">Ver perfil</Link>
              {estado.pagado && <p className="font-label text-[10px] tracking-widest text-niebla uppercase">Publicidad · Estado destacado</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
