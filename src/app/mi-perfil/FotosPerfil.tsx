"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LIMITES, TIPOS_FOTO, TIPOS_VIDEO } from "@/data/consentimientos";
import { api, subirConProgreso } from "@/app/registro/subida";

export interface Medio {
  id: string;
  tipo: "foto" | "video";
  pendiente: boolean;
  portada: boolean;
}

type Subida = { clave: string; nombre: string; progreso: number };

export default function FotosPerfil({ inicial, aprobado }: { inicial: Medio[]; aprobado: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [subidas, setSubidas] = useState<Subida[]>([]);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const medios = inicial;
  const fotos = medios.filter((m) => m.tipo === "foto").length;
  const videos = medios.length - fotos;

  async function subir(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setOk("");
    let f = fotos;
    let v = videos;
    const lista: Array<{ file: File; clave: string }> = [];
    const avisos: string[] = [];
    for (const file of Array.from(files)) {
      const esFoto = TIPOS_FOTO.includes(file.type);
      const esVideo = TIPOS_VIDEO.includes(file.type) || /\.mov$/i.test(file.name);
      if (!esFoto && !esVideo) { avisos.push(`${file.name}: formato no permitido.`); continue; }
      if (file.size > (esFoto ? LIMITES.mbFoto : LIMITES.mbVideo) * 1024 * 1024) { avisos.push(`${file.name}: supera ${esFoto ? LIMITES.mbFoto : LIMITES.mbVideo} MB.`); continue; }
      if (esFoto ? ++f > LIMITES.fotos : ++v > LIMITES.videos) { avisos.push(`${file.name}: llegaste al máximo de ${esFoto ? `${LIMITES.fotos} fotos` : `${LIMITES.videos} videos`}.`); continue; }
      lista.push({ file, clave: `${file.name}-${file.size}-${Math.random()}` });
    }
    setSubidas(lista.map((x) => ({ clave: x.clave, nombre: x.file.name, progreso: 0 })));
    let subidos = 0;
    for (const { file, clave } of lista) {
      const avance = (p: number) => setSubidas((s) => s.map((x) => (x.clave === clave ? { ...x, progreso: p } : x)));
      try {
        const mime = file.type || (/\.mov$/i.test(file.name) ? "video/quicktime" : "image/jpeg");
        const { archivoId, url } = await api<{ archivoId: string; url: string }>("/api/cuenta/fotos", { accion: "preparar", mime, tamano: file.size });
        await subirConProgreso(url, file, mime, (p) => avance(Math.min(99, Math.max(1, p))));
        await api("/api/cuenta/fotos", { accion: "confirmar", archivoId });
        avance(100);
        subidos++;
      } catch (e) {
        avisos.push(e instanceof Error ? e.message : `${file.name}: no se pudo subir.`);
      }
    }
    setSubidas([]);
    if (input.current) input.current.value = "";
    if (avisos.length) setError(avisos.join(" "));
    if (subidos) {
      setOk(aprobado
        ? `${subidos === 1 ? "Archivo subido" : `${subidos} archivos subidos`}. Lo publicaremos cuando nuestro equipo lo revise.`
        : `${subidos === 1 ? "Archivo subido" : `${subidos} archivos subidos`}. Lo revisaremos junto con tu perfil.`);
      router.refresh();
    }
  }

  async function accion(accion: "borrar" | "portada", id: string) {
    setError("");
    setOk("");
    setOcupado(id);
    try {
      await api("/api/cuenta/fotos", { accion, archivoId: id });
      setOk(accion === "borrar" ? "Archivo borrado." : "Portada actualizada.");
      setConfirmar(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo completar.");
    } finally {
      setOcupado(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-grafito bg-carbon/60 p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Mis fotos y videos</h2>
          <p className="mt-1 text-sm text-niebla">
            {fotos} de {LIMITES.fotos} fotos · {videos} de {LIMITES.videos} videos.
            {aprobado ? " Las nuevas se publican cuando nuestro equipo las revisa. Lo que borres se quita de inmediato." : " Lo que subas se revisa junto con tu perfil."}
          </p>
        </div>
        <button type="button" className="boton" disabled={subidas.length > 0} onClick={() => input.current?.click()}>
          {subidas.length ? "Subiendo…" : "Agregar fotos o videos"}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept={[...TIPOS_FOTO, ...TIPOS_VIDEO, ".mov"].join(",")}
          className="hidden"
          onChange={(e) => void subir(e.target.files)}
        />
      </div>

      {subidas.length > 0 && (
        <ul className="mt-4 space-y-2">
          {subidas.map((s) => (
            <li key={s.clave} className="text-sm">
              <span className="text-niebla">{s.nombre}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-grafito"><span className="block h-full bg-champagne transition-all" style={{ width: `${s.progreso}%` }} /></span>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      {ok && <p role="status" className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{ok}</p>}

      {medios.length === 0 ? (
        <p className="mt-6 text-sm text-niebla">Aún no tienes fotos. Agrega al menos una para tu perfil.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {medios.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border border-grafito bg-onix">
              <div className="relative">
                {m.tipo === "foto" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/cuenta/archivo/${m.id}`} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
                ) : (
                  <video src={`/api/cuenta/archivo/${m.id}`} controls preload="metadata" playsInline className="aspect-[3/4] w-full bg-onix object-cover" />
                )}
                <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
                  {m.portada && <span className="rounded-full bg-champagne px-2.5 py-0.5 font-label text-[11px] tracking-wider text-onix uppercase">Portada</span>}
                  {m.pendiente && <span className="rounded-full bg-onix/80 px-2.5 py-0.5 font-label text-[11px] tracking-wider text-champagne-claro uppercase">En revisión</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 p-2.5">
                {confirmar === m.id ? (
                  <>
                    <span className="w-full text-xs text-niebla">¿Borrar este archivo?</span>
                    <button type="button" className="rounded-full border border-red-400/60 px-3 py-1.5 text-xs text-red-200 hover:bg-red-400/10" disabled={ocupado === m.id} onClick={() => void accion("borrar", m.id)}>
                      {ocupado === m.id ? "Borrando…" : "Sí, borrar"}
                    </button>
                    <button type="button" className="rounded-full border border-grafito px-3 py-1.5 text-xs hover:border-champagne" onClick={() => setConfirmar(null)}>No</button>
                  </>
                ) : (
                  <>
                    {m.tipo === "foto" && !m.portada && !m.pendiente && (
                      <button type="button" className="rounded-full border border-grafito px-3 py-1.5 text-xs hover:border-champagne" disabled={ocupado === m.id} onClick={() => void accion("portada", m.id)}>
                        Hacer portada
                      </button>
                    )}
                    <button type="button" className="rounded-full border border-grafito px-3 py-1.5 text-xs text-red-200 hover:border-red-400/60" onClick={() => setConfirmar(m.id)}>
                      Borrar
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
