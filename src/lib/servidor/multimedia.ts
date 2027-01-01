import "server-only";
import { rutaLista, rutaMarcada, rutaMini, tieneMini } from "@/lib/medios";
import { db, registrarBitacora } from "./almacen";
import { ErrorUsuario } from "./errores";

const extension: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

/** `listo`: el navegador ya optimizó el archivo. `marca`: lo mandó una página abierta antes del cambio, que aún graba la marca. */
export function nuevaRutaMultimedia(registroId: string, archivoId: string, mime: string, cuerpo: Record<string, unknown>) {
  const base = `multimedia/${registroId}/${archivoId}`;
  const listo = cuerpo.listo === true;
  if (!listo && cuerpo.marca !== true) return `${base}.${extension[mime]}`;
  if (mime !== "image/jpeg" && mime !== "video/mp4") throw new ErrorUsuario("Formato no permitido.");
  return listo ? rutaLista(base, mime) : rutaMarcada(base, mime);
}

export async function urlsSubida(ruta: string, reemplazar = false) {
  const [url, urlMini] = await Promise.all([
    db().urlSubida(ruta, reemplazar),
    tieneMini(ruta) ? db().urlSubida(rutaMini(ruta), reemplazar) : undefined,
  ]);
  return { url, urlMini };
}

/* ── Optimizar lo que se subió sin convertir (automático, con el panel del administrador abierto) ── */

/** Lo que falta en perfiles publicados o en revisión. Primero lo que ya ve el público. Lo que ya tiene la marca grabada no se toca. */
export async function archivosPorPreparar() {
  const [fotos, videos, aprobados, enRevision] = await Promise.all([
    db().buscar("archivos", { clase: "foto", subido: true }, { campo: "creado", desc: true }),
    db().buscar("archivos", { clase: "video", subido: true }, { campo: "creado", desc: true }),
    db().buscar("registros", { estado: "aprobado" }),
    db().buscar("registros", { estado: "pendiente" }),
  ]);
  const publicos = new Set(aprobados.map((r) => r.id));
  const vigentes = new Set([...publicos, ...enRevision.map((r) => r.id)]);
  return [...fotos, ...videos]
    .filter((a) => !a.cifrado && !tieneMini(a.ruta) && vigentes.has(a.registro_id))
    .sort((a, b) => Number(publicos.has(b.registro_id)) - Number(publicos.has(a.registro_id)))
    .map((a) => ({ id: a.id, tipo: a.clase as "foto" | "video" }));
}

async function porPreparar(id: unknown) {
  const [a] = await db().buscar("archivos", { id: String(id) });
  if (!a || !a.subido || a.cifrado || (a.clase !== "foto" && a.clase !== "video")) throw new ErrorUsuario("Archivo no encontrado.");
  if (tieneMini(a.ruta)) throw new ErrorUsuario("Este archivo ya está listo.");
  const mime = a.clase === "video" ? "video/mp4" : "image/jpeg";
  // El original se conserva: la versión nueva va en su propia ruta.
  return { a, mime, ruta: rutaLista(a.ruta, mime) };
}

export async function prepararVersion(cuerpo: Record<string, unknown>) {
  const { a, ruta } = await porPreparar(cuerpo.archivoId);
  return { archivoId: a.id, ...(await urlsSubida(ruta, true)) };
}

export async function confirmarVersion(cuerpo: Record<string, unknown>) {
  const { a, mime, ruta } = await porPreparar(cuerpo.archivoId);
  // Comprueba que los dos archivos llegaron antes de cambiar lo que ve el público.
  for (const r of [ruta, rutaMini(ruta)]) {
    const resp = await db().leerObjeto(r, "bytes=0-0");
    await resp.body?.cancel();
    if (!resp.ok) throw new ErrorUsuario("La subida no terminó. Intenta de nuevo.");
  }
  await db().actualizar("archivos", a.id, { ruta, mime, tamano: Number(cuerpo.tamano) || a.tamano });
  // La ruta anterior queda anotada, por si hay que volver a ella.
  await registrarBitacora(a.registro_id, "archivo_optimizado", `${a.clase} · antes: ${a.ruta}`);
}
