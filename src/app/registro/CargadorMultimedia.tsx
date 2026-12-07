"use client";

import { useEffect, useRef, useState } from "react";

/** Límites configurables (en producción vienen del panel administrativo). */
export const LIMITES = { fotos: 20, videos: 5, mbFoto: 10, mbVideo: 100 };
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
const TIPOS_VIDEO = ["video/mp4", "video/quicktime"];

export interface Archivo {
  id: string;
  nombre: string;
  tipo: "foto" | "video";
  url: string;
  tamano: number;
  progreso: number;
  pausado: boolean;
}

export default function CargadorMultimedia({ archivos, setArchivos }: { archivos: Archivo[]; setArchivos: React.Dispatch<React.SetStateAction<Archivo[]>> }) {
  const [arrastrando, setArrastrando] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  // Carga simulada por partes (en producción: subida multiparte reanudable a S3 con URLs prefirmadas).
  useEffect(() => {
    const t = setInterval(() => {
      setArchivos((lista) =>
        lista.some((a) => a.progreso < 100 && !a.pausado)
          ? lista.map((a) => (a.progreso < 100 && !a.pausado ? { ...a, progreso: Math.min(100, a.progreso + (a.tipo === "foto" ? 18 : 7)) } : a))
          : lista,
      );
    }, 250);
    return () => clearInterval(t);
  }, [setArchivos]);

  function agregar(files: FileList | null) {
    if (!files) return;
    const nuevos: Archivo[] = [];
    const errores: string[] = [];
    let fotos = archivos.filter((a) => a.tipo === "foto").length;
    let videos = archivos.filter((a) => a.tipo === "video").length;
    for (const f of Array.from(files)) {
      const esFoto = TIPOS_FOTO.includes(f.type);
      const esVideo = TIPOS_VIDEO.includes(f.type) || /\.mov$/i.test(f.name);
      if (!esFoto && !esVideo) { errores.push(`${f.name}: formato no permitido.`); continue; }
      if (esFoto && f.size > LIMITES.mbFoto * 1024 * 1024) { errores.push(`${f.name}: supera ${LIMITES.mbFoto} MB.`); continue; }
      if (esVideo && f.size > LIMITES.mbVideo * 1024 * 1024) { errores.push(`${f.name}: supera ${LIMITES.mbVideo} MB.`); continue; }
      if (esFoto && fotos >= LIMITES.fotos) { errores.push(`Máximo ${LIMITES.fotos} fotografías.`); continue; }
      if (esVideo && videos >= LIMITES.videos) { errores.push(`Máximo ${LIMITES.videos} videos.`); continue; }
      if (esFoto) fotos++; else videos++;
      nuevos.push({ id: crypto.randomUUID(), nombre: f.name, tipo: esFoto ? "foto" : "video", url: URL.createObjectURL(f), tamano: f.size, progreso: 0, pausado: false });
    }
    setAvisos(errores);
    setArchivos((l) => [...l, ...nuevos]);
  }

  function mover(i: number, dir: number) {
    setArchivos((l) => {
      const n = [...l];
      const j = i + dir;
      if (j < 0 || j >= n.length) return l;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  function principal(i: number) {
    setArchivos((l) => [l[i], ...l.filter((_, k) => k !== i)]);
  }

  function eliminar(id: string) {
    setArchivos((l) => {
      const a = l.find((x) => x.id === id);
      if (a) URL.revokeObjectURL(a.url);
      return l.filter((x) => x.id !== id);
    });
  }

  function alternarPausa(id: string) {
    setArchivos((l) => l.map((a) => (a.id === id ? { ...a, pausado: !a.pausado } : a)));
  }

  const nFotos = archivos.filter((a) => a.tipo === "foto").length;
  const nVideos = archivos.length - nFotos;

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastrando(false); agregar(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") input.current?.click(); }}
        role="button"
        tabIndex={0}
        className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${arrastrando ? "border-champagne bg-champagne/10" : "border-grafito hover:border-champagne/60"}`}
      >
        <p className="font-display text-2xl">Arrastra tus fotos y videos aquí</p>
        <p className="mt-2 text-sm text-niebla">o toca para elegirlos desde tu celular o computador</p>
        <p className="mt-3 text-xs text-niebla">JPG, PNG, WEBP hasta {LIMITES.mbFoto} MB · MP4, MOV hasta {LIMITES.mbVideo} MB</p>
        <input ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,image/jpeg,image/png,image/webp,video/mp4,video/quicktime" className="sr-only" onChange={(e) => { agregar(e.target.files); e.target.value = ""; }} />
      </div>

      <div className="mt-4 flex flex-wrap justify-between gap-2 font-label text-sm text-niebla">
        <span>Fotos {nFotos}/{LIMITES.fotos} · Videos {nVideos}/{LIMITES.videos}</span>
        <span>🔒 Privados hasta que moderación los apruebe</span>
      </div>

      {avisos.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {avisos.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      )}

      {archivos.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {archivos.map((a, i) => (
            <li key={a.id} className={`overflow-hidden rounded-xl border bg-onix ${i === 0 ? "border-champagne" : "border-grafito"}`}>
              <div className="relative aspect-[3/4] bg-carbon">
                {a.tipo === "foto" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={a.nombre} className="h-full w-full object-cover" />
                ) : (
                  <video src={a.url} className="h-full w-full object-cover" muted playsInline />
                )}
                {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-champagne px-2 py-0.5 font-label text-[11px] text-onix uppercase">Principal</span>}
                {a.tipo === "video" && <span className="absolute top-2 right-2 rounded-full bg-onix/70 px-2 py-0.5 font-label text-[11px] text-champagne">Video</span>}
                {a.progreso < 100 && (
                  <div className="absolute inset-x-0 bottom-0 bg-onix/85 p-2">
                    <div className="h-1 overflow-hidden rounded bg-grafito"><div className="h-full bg-champagne transition-all" style={{ width: `${a.progreso}%` }} /></div>
                    <div className="mt-1 flex justify-between text-[11px] text-niebla">
                      <span>{a.pausado ? "Pausada" : `${a.progreso} %`}</span>
                      <button type="button" className="text-champagne" onClick={() => alternarPausa(a.id)}>{a.pausado ? "Reanudar" : "Pausar"}</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5">
                <button type="button" aria-label="Mover antes" className="h-9 w-9 rounded text-niebla hover:text-champagne disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)}>←</button>
                <button type="button" className="h-9 flex-1 rounded font-label text-[11px] tracking-wide text-niebla uppercase hover:text-champagne disabled:opacity-30" disabled={i === 0 || a.tipo !== "foto"} onClick={() => principal(i)}>Principal</button>
                <button type="button" aria-label="Mover después" className="h-9 w-9 rounded text-niebla hover:text-champagne disabled:opacity-30" disabled={i === archivos.length - 1} onClick={() => mover(i, 1)}>→</button>
                <button type="button" aria-label={`Eliminar ${a.nombre}`} className="h-9 w-9 rounded text-niebla hover:text-red-300" onClick={() => eliminar(a.id)}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-niebla">Simulado: los archivos se quedan en tu navegador y no se suben a ningún servidor.</p>
    </div>
  );
}
