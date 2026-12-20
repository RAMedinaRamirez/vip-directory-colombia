"use client";

import type { Archivo } from "./CargadorMultimedia";

export async function api<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const r = await fetch(ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "No se pudo conectar con el servidor.");
  return d as T;
}

/** Reduce la foto del documento a JPEG de máximo 1800 px para que pese menos de 4 MB. */
export async function comprimir(f: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(f);
    const escala = Math.min(1, 1800 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    if (b) return b;
  } catch {
    /* si el navegador no puede leerla, se envía tal cual */
  }
  return f;
}

export function subirConProgreso(url: string, archivo: File, mime: string, alAvanzar: (p: number) => void) {
  return new Promise<void>((ok, falla) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", mime);
    x.setRequestHeader("x-upsert", "false");
    x.upload.onprogress = (e) => e.lengthComputable && alAvanzar(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : falla(new Error(`La subida de ${archivo.name} falló (${x.status}).`)));
    x.onerror = () => falla(new Error(`Se perdió la conexión subiendo ${archivo.name}.`));
    x.send(archivo);
  });
}

export interface Envio {
  id?: string;
  token?: string;
  /** Ya se enviaron los datos del formulario al borrador. */
  completo?: boolean;
  /** Archivos subidos durante el envío final: id local → id en el servidor. */
  remotos?: Map<string, string>;
  hechos: Set<string>;
}

let iniciando: Promise<void> | null = null;

/** Crea (una sola vez) el borrador en el servidor para subir fotos de inmediato. */
export async function asegurarBorrador(envio: Envio) {
  if (envio.id) return;
  iniciando ??= api<{ id: string; token: string }>("/api/registro/iniciar", {}).then((r) => {
    envio.id = r.id;
    envio.token = r.token;
  }).finally(() => { iniciando = null; });
  await iniciando;
}

/** Sube una foto o video al almacenamiento privado y devuelve su id en el servidor. */
export async function subirArchivo(envio: Envio, a: Archivo, orden: number, alAvanzar: (p: number) => void) {
  await asegurarBorrador(envio);
  const base = { id: envio.id, token: envio.token };
  const file = a.file!;
  const mime = file.type || (a.tipo === "video" ? "video/quicktime" : "image/jpeg");
  const { archivoId, url } = await api<{ archivoId: string; url: string }>("/api/registro/archivo", { ...base, mime, tamano: file.size, orden });
  await subirConProgreso(url, file, mime, alAvanzar);
  await api("/api/registro/archivo/confirmar", { ...base, archivoId });
  return archivoId;
}

export async function borrarArchivo(envio: Envio, archivoId: string) {
  if (!envio.id) return;
  await api("/api/registro/archivo/borrar", { id: envio.id, token: envio.token, archivoId });
}

export async function enviarRegistro(opts: {
  envio: Envio;
  datos: Record<string, unknown>;
  documentos: Array<{ clase: string; file: File }>;
  archivos: Archivo[];
  alAvanzar: (clave: string, progreso: number) => void;
}) {
  const { envio, datos, documentos, archivos, alAvanzar } = opts;
  if (!envio.completo) {
    const r = await api<{ id: string; token: string }>("/api/registro", { ...datos, id: envio.id, token: envio.token });
    envio.id = r.id;
    envio.token = r.token;
    envio.completo = true;
  }
  const base = { id: envio.id, token: envio.token };

  for (const d of documentos) {
    if (envio.hechos.has(d.clase)) continue;
    alAvanzar(d.clase, 10);
    const fd = new FormData();
    fd.set("id", envio.id!);
    fd.set("token", envio.token!);
    fd.set("clase", d.clase);
    const b = await comprimir(d.file);
    fd.set("archivo", b instanceof File ? b : new File([b], `${d.clase}.jpg`, { type: "image/jpeg" }));
    const r = await fetch("/api/registro/documento", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "No se pudo subir el documento.");
    envio.hechos.add(d.clase);
    alAvanzar(d.clase, 100);
  }

  const ids: string[] = [];
  const remotos = (envio.remotos ??= new Map<string, string>());
  for (const [orden, a] of archivos.entries()) {
    let remoto = a.remotoId ?? remotos.get(a.id);
    if (!remoto && a.file) {
      remoto = await subirArchivo(envio, a, orden, (p) => alAvanzar(a.id, p));
      alAvanzar(a.id, 100);
    }
    if (remoto) { ids.push(remoto); remotos.set(a.id, remoto); }
  }
  const elegida = archivos.find((a) => a.portada && a.tipo === "foto") ?? archivos.find((a) => a.tipo === "foto");
  const portada = elegida ? remotos.get(elegida.id) : undefined;

  await api("/api/registro/enviar", { ...base, orden: ids, portada });
}
