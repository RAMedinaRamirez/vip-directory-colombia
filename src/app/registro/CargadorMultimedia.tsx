"use client";

import { useRef, useState } from "react";
import { LIMITES, TIPOS_FOTO, TIPOS_VIDEO } from "@/data/consentimientos";
import { borrarArchivo, subirArchivo, type Envio } from "./subida";

export { LIMITES };

export interface Archivo {
  id: string;
  nombre: string;
  tipo: "foto" | "video";
  url: string;
  tamano: number;
  /** 0–100; 100 cuando ya está guardado en el servidor. */
  progreso: number;
  /** Id del archivo en el servidor, cuando ya se subió. */
  remotoId?: string;
  error?: string;
  /** Foto elegida como portada del perfil. */
  portada?: boolean;
  file?: File;
}

type Props = {
  archivos: Archivo[];
  setArchivos: React.Dispatch<React.SetStateAction<Archivo[]>>;
  envio: React.RefObject<Envio>;
};

export const subidaTerminada = (a: Archivo) => !!a.remotoId;

export default function CargadorMultimedia({ archivos, setArchivos, envio }: Props) {
  const [arrastrando, setArrastrando] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const cola = useRef<Promise<void>>(Promise.resolve());
  const borrados = useRef(new Set<string>());

  const cambiar = (id: string, c: Partial<Archivo>) => setArchivos((l) => l.map((a) => (a.id === id ? { ...a, ...c } : a)));

  function encolar(a: Archivo, orden: number) {
    cola.current = cola.current.then(async () => {
      if (borrados.current.has(a.id)) return;
      cambiar(a.id, { error: undefined, progreso: 1 });
      try {
        const remotoId = await subirArchivo(envio.current, a, orden, (p) => cambiar(a.id, { progreso: Math.min(99, Math.max(1, p)) }));
        if (borrados.current.has(a.id)) { void borrarArchivo(envio.current, remotoId).catch(() => {}); return; }
        cambiar(a.id, { remotoId, progreso: 100 });
      } catch (e) {
        cambiar(a.id, { progreso: 0, error: e instanceof Error ? e.message : "No se pudo subir." });
      }
    });
  }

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
      nuevos.push({ id: crypto.randomUUID(), nombre: f.name, tipo: esFoto ? "foto" : "video", url: URL.createObjectURL(f), tamano: f.size, progreso: 0, file: f });
    }
    setAvisos(errores);
    const hayPortada = archivos.some((a) => a.portada);
    const primeraFoto = nuevos.find((n) => n.tipo === "foto");
    if (!hayPortada && primeraFoto) primeraFoto.portada = true;
    setArchivos((l) => [...l, ...nuevos]);
    nuevos.forEach((n, i) => encolar(n, archivos.length + i));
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

  function elegirPortada(id: string) {
    setArchivos((l) => l.map((a) => ({ ...a, portada: a.id === id })));
  }

  function eliminar(a: Archivo) {
    borrados.current.add(a.id);
    if (a.remotoId) void borrarArchivo(envio.current, a.remotoId).catch(() => {});
    URL.revokeObjectURL(a.url);
    setArchivos((l) => {
      const resto = l.filter((x) => x.id !== a.id);
      if (a.portada) {
        const otra = resto.find((x) => x.tipo === "foto");
        return resto.map((x) => ({ ...x, portada: x === otra }));
      }
      return resto;
    });
  }

  const nFotos = archivos.filter((a) => a.tipo === "foto").length;
  const nVideos = archivos.length - nFotos;
  const pendientes = archivos.filter((a) => !a.remotoId && !a.error).length;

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
        <span>Fotos {nFotos}/{LIMITES.fotos} · Videos {nVideos}/{LIMITES.videos}{pendientes > 0 && <> · subiendo {pendientes}…</>}</span>
        <span>🔒 Privados hasta que moderación los apruebe</span>
      </div>

      {avisos.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {avisos.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      )}

      {archivos.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-live="polite">
          {archivos.map((a, i) => (
            <li key={a.id} className={`overflow-hidden rounded-xl border bg-onix ${a.portada ? "border-champagne" : "border-grafito"}`}>
              <div className="relative aspect-[3/4] bg-carbon">
                {a.tipo === "foto" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={a.nombre} className={`h-full w-full object-cover transition ${a.remotoId ? "" : "opacity-60"}`} />
                ) : (
                  <video src={a.url} className={`h-full w-full object-cover ${a.remotoId ? "" : "opacity-60"}`} muted playsInline />
                )}
                {a.portada && <span className="absolute top-2 left-2 rounded-full bg-champagne px-2 py-0.5 font-label text-[11px] text-onix uppercase">Portada</span>}
                {a.tipo === "video" && <span className="absolute top-2 right-2 rounded-full bg-onix/70 px-2 py-0.5 font-label text-[11px] text-champagne">Video</span>}
                {a.remotoId ? (
                  <span className="absolute right-2 bottom-2 rounded-full bg-emerald-500/90 px-2 py-0.5 font-label text-[11px] text-onix">✓ Subida</span>
                ) : a.error ? (
                  <div className="absolute inset-x-0 bottom-0 bg-onix/90 p-2 text-[11px] text-red-200">
                    <p className="line-clamp-2">{a.error}</p>
                    <button type="button" className="mt-1 text-champagne" onClick={() => encolar(a, i)}>Reintentar</button>
                  </div>
                ) : (
                  <div className="absolute inset-x-0 bottom-0 bg-onix/85 p-2">
                    <div className="h-1 overflow-hidden rounded bg-grafito"><div className="h-full bg-champagne transition-all" style={{ width: `${a.progreso}%` }} /></div>
                    <p className="mt-1 text-[11px] text-niebla">{a.progreso ? `${a.tipo === "video" && a.progreso < 70 ? "Preparando" : "Subiendo"} ${a.progreso} %` : "En espera…"}</p>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5">
                <button type="button" aria-label="Mover antes" className="h-9 w-8 rounded text-niebla hover:text-champagne disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)}>←</button>
                {a.tipo === "foto" ? (
                  <label className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 font-label text-[11px] tracking-wide text-niebla uppercase">
                    <input type="checkbox" className="h-4 w-4 accent-champagne" checked={!!a.portada} onChange={() => elegirPortada(a.id)} aria-label={`Usar ${a.nombre} como portada`} />
                    Portada
                  </label>
                ) : <span className="flex-1" />}
                <button type="button" aria-label="Mover después" className="h-9 w-8 rounded text-niebla hover:text-champagne disabled:opacity-30" disabled={i === archivos.length - 1} onClick={() => mover(i, 1)}>→</button>
                <button type="button" aria-label={`Eliminar ${a.nombre}`} className="h-9 w-8 rounded text-niebla hover:text-red-300" onClick={() => eliminar(a)}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-niebla">Cada archivo se sube en privado apenas lo eliges, y se publica con la marca de agua del directorio para proteger tu contenido. De tus fotos guardamos además una copia sin marca que nadie ve en la página. Los videos tardan un poco más: no cierres esta página mientras se preparan. Marca la casilla «Portada» en la foto que quieres que se vea primero en tu perfil.</p>
    </div>
  );
}
