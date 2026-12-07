"use client";

import type { Archivo } from "./CargadorMultimedia";

async function api<T>(ruta: string, cuerpo: unknown): Promise<T> {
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

function subirConProgreso(url: string, archivo: File, mime: string, alAvanzar: (p: number) => void) {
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
  hechos: Set<string>;
}

export async function enviarRegistro(opts: {
  envio: Envio;
  datos: unknown;
  documentos: Array<{ clase: string; file: File }>;
  archivos: Archivo[];
  alAvanzar: (clave: string, progreso: number) => void;
}) {
  const { envio, datos, documentos, archivos, alAvanzar } = opts;
  if (!envio.id) {
    const r = await api<{ id: string; token: string }>("/api/registro", datos);
    envio.id = r.id;
    envio.token = r.token;
  }
  const base = { id: envio.id, token: envio.token };

  for (const d of documentos) {
    if (envio.hechos.has(d.clase)) continue;
    alAvanzar(d.clase, 10);
    const fd = new FormData();
    fd.set("id", envio.id);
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

  for (const [orden, a] of archivos.entries()) {
    if (envio.hechos.has(a.id) || !a.file) continue;
    const mime = a.file.type || (a.tipo === "video" ? "video/quicktime" : "image/jpeg");
    const { archivoId, url } = await api<{ archivoId: string; url: string }>("/api/registro/archivo", { ...base, mime, tamano: a.file.size, orden });
    await subirConProgreso(url, a.file, mime, (p) => alAvanzar(a.id, p));
    await api("/api/registro/archivo/confirmar", { ...base, archivoId });
    envio.hechos.add(a.id);
    alAvanzar(a.id, 100);
  }

  await api("/api/registro/enviar", base);
}
