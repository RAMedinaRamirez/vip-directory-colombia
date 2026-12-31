"use client";

import { useRef, useState } from "react";
import FotoMarcador from "@/components/FotoMarcador";
import MarcaEncima from "@/components/MarcaEncima";
import Visor from "./Visor";
import type { Perfil } from "@/data/perfiles";

export default function Galeria({ perfil }: { perfil: Perfil }) {
  const pista = useRef<HTMLDivElement>(null);
  const fotos = Math.min(perfil.fotos, 8);
  const reales = perfil.medios;
  const fotosReales = reales?.filter((m) => m.tipo === "foto") ?? [];
  const [abierta, setAbierta] = useState<number | null>(null);
  function mover(dir: number) {
    const el = pista.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  }
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Galería · {perfil.fotos} fotos</h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => mover(-1)} aria-label="Fotos anteriores" className="h-10 w-10 rounded-full border border-grafito text-champagne hover:border-champagne">←</button>
          <button type="button" onClick={() => mover(1)} aria-label="Fotos siguientes" className="h-10 w-10 rounded-full border border-grafito text-champagne hover:border-champagne">→</button>
        </div>
      </div>
      <div
        ref={pista}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); }}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 focus-visible:outline-1 focus-visible:outline-champagne"
      >
        {reales
          ? fotosReales.map((m, i) => (
              <button key={m.url} type="button" onClick={() => setAbierta(i)} aria-label={`Ampliar foto ${i + 1} de ${perfil.nombre}`} className="w-[38%] flex-none snap-start sm:w-[28%]">
                <FotoMarcador src={m.url} mini={m.mini} marcada={m.marca} chica tono={perfil.tono} nombre={perfil.nombre} className="aspect-[3/4] rounded-xl" />
              </button>
            ))
          : Array.from({ length: fotos }, (_, i) => (
              <FotoMarcador key={i} tono={perfil.tono} indice={i + 1} nombre={perfil.nombre} className="aspect-[3/4] w-[38%] flex-none snap-start rounded-xl sm:w-[28%]" />
            ))}
      </div>
      {perfil.videos > 0 && (
        <>
          <h2 className="mt-8 mb-3 font-label text-sm tracking-widest text-champagne uppercase">Videos · {perfil.videos}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {reales
              ? reales.filter((m) => m.tipo === "video").map((m) => (
                  <div key={m.url} data-protegido="" className="relative">
                    <video
                      src={m.url}
                      poster={m.mini}
                      controls
                      controlsList={`nodownload noremoteplayback${m.marca ? "" : " nofullscreen"}`}
                      disablePictureInPicture
                      disableRemotePlayback
                      preload={m.mini ? "none" : "metadata"}
                      playsInline
                      className="aspect-video w-full rounded-xl bg-carbon"
                    />
                    {!m.marca && <MarcaEncima />}
                  </div>
                ))
              : Array.from({ length: perfil.videos }, (_, i) => (
              <div key={i} className="relative">
                <FotoMarcador tono={perfil.tono} indice={i + 9} nombre={perfil.nombre} className="aspect-video rounded-xl" />
                <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full border border-champagne/70 bg-onix/60 text-champagne">▶</span>
              </div>
            ))}
          </div>
        </>
      )}
      {abierta !== null && <Visor fotos={fotosReales} nombre={perfil.nombre} indice={abierta} ir={setAbierta} />}
    </section>
  );
}
