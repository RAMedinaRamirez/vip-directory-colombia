"use client";

import { useEffect, useRef } from "react";
import MarcaEncima from "@/components/MarcaEncima";
import type { Perfil } from "@/data/perfiles";

type Props = {
  fotos: NonNullable<Perfil["medios"]>;
  nombre: string;
  indice: number;
  ir: (i: number | null) => void;
};

/** Foto ampliada dentro de la página (reemplaza abrir el archivo en otra pestaña). */
export default function Visor({ fotos, nombre, indice, ir }: Props) {
  const total = fotos.length;
  const inicioX = useRef<number | null>(null);
  const cerrar = useRef<HTMLButtonElement>(null);
  const foto = fotos[indice];

  useEffect(() => {
    const antes = document.body.style.overflow;
    const foco = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    cerrar.current?.focus();
    return () => { document.body.style.overflow = antes; foco?.focus(); };
  }, []);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") ir(null);
      if (e.key === "ArrowRight") ir((indice + 1) % total);
      if (e.key === "ArrowLeft") ir((indice - 1 + total) % total);
    };
    window.addEventListener("keydown", tecla);
    // Deja lista la siguiente.
    if (total > 1) new Image().src = fotos[(indice + 1) % total].url;
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, total, fotos, ir]);

  const boton = "absolute z-10 flex h-12 w-12 items-center justify-center rounded-full bg-onix/60 text-2xl text-marfil hover:text-champagne";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${indice + 1} de ${total} de ${nombre}`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-onix/95 p-3 sm:p-8"
      onClick={() => ir(null)}
      onTouchStart={(e) => { inicioX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - (inicioX.current ?? e.changedTouches[0].clientX);
        if (total > 1 && Math.abs(d) > 50) ir((indice + (d < 0 ? 1 : -1) + total) % total);
      }}
    >
      <div data-protegido="" className="relative" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={foto.url} src={foto.url} alt={`Foto ${indice + 1} de ${nombre}`} draggable={false} className="max-h-[88dvh] max-w-full rounded-lg bg-cover bg-center object-contain" style={foto.mini ? { backgroundImage: `url("${foto.mini}")` } : undefined} />
        {!foto.marca && <MarcaEncima />}
      </div>
      <button ref={cerrar} type="button" aria-label="Cerrar" className={`${boton} top-3 right-3`} onClick={() => ir(null)}>✕</button>
      {total > 1 && (
        <>
          <button type="button" aria-label="Foto anterior" className={`${boton} top-1/2 left-3 -translate-y-1/2`} onClick={(e) => { e.stopPropagation(); ir((indice - 1 + total) % total); }}>‹</button>
          <button type="button" aria-label="Foto siguiente" className={`${boton} top-1/2 right-3 -translate-y-1/2`} onClick={(e) => { e.stopPropagation(); ir((indice + 1) % total); }}>›</button>
        </>
      )}
    </div>
  );
}
