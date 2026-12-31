import "server-only";
import { rutaLimpia, rutaMarcada, rutaMini, tieneMarca } from "@/lib/medios";
import { ahora, db, registrarBitacora } from "./almacen";
import { ErrorUsuario } from "./errores";

const extension: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

/** `marca`: el navegador ya comprimió el archivo y le grabó la marca de agua. */
export function nuevaRutaMultimedia(registroId: string, archivoId: string, mime: string, marca: boolean) {
  const base = `multimedia/${registroId}/${archivoId}`;
  if (!marca) return `${base}.${extension[mime]}`;
  if (mime !== "image/jpeg" && mime !== "video/mp4") throw new ErrorUsuario("Formato no permitido.");
  return rutaMarcada(base, mime);
}

export async function urlsSubida(ruta: string, reemplazar = false) {
  const marcada = tieneMarca(ruta);
  const [url, urlMini, urlLimpia] = await Promise.all([
    db().urlSubida(ruta, reemplazar),
    marcada ? db().urlSubida(rutaMini(ruta), reemplazar) : undefined,
    // Al marcar un archivo que ya existía, en esa ruta está el original: no se toca.
    marcada && !reemplazar && ruta.endsWith(".jpg") ? db().urlSubida(rutaLimpia(ruta)) : undefined,
  ]);
  return { url, urlMini, urlLimpia };
}

/* ── Poner la marca a archivos que se subieron sin ella (automático, con el panel del administrador abierto) ── */

/** Lo que falta por marcar en perfiles publicados o en revisión. Primero lo que ya ve el público. */
export async function archivosSinMarca() {
  const [fotos, videos, aprobados, enRevision] = await Promise.all([
    db().buscar("archivos", { clase: "foto", subido: true }, { campo: "creado", desc: true }),
    db().buscar("archivos", { clase: "video", subido: true }, { campo: "creado", desc: true }),
    db().buscar("registros", { estado: "aprobado" }),
    db().buscar("registros", { estado: "pendiente" }),
  ]);
  const publicos = new Set(aprobados.map((r) => r.id));
  const vigentes = new Set([...publicos, ...enRevision.map((r) => r.id)]);
  return [...fotos, ...videos]
    .filter((a) => !a.cifrado && !tieneMarca(a.ruta) && vigentes.has(a.registro_id))
    .sort((a, b) => Number(publicos.has(b.registro_id)) - Number(publicos.has(a.registro_id)))
    .map((a) => ({ id: a.id, tipo: a.clase as "foto" | "video" }));
}

async function sinMarca(id: unknown) {
  const [a] = await db().buscar("archivos", { id: String(id) });
  if (!a || !a.subido || a.cifrado || (a.clase !== "foto" && a.clase !== "video")) throw new ErrorUsuario("Archivo no encontrado.");
  if (tieneMarca(a.ruta)) throw new ErrorUsuario("Este archivo ya tiene la marca de agua.");
  // El original se conserva en privado: su ruta es la base de la nueva.
  return { a, ruta: rutaMarcada(a.ruta, a.clase === "video" ? "video/mp4" : "image/jpeg") };
}

export async function prepararMarca(cuerpo: Record<string, unknown>) {
  const { a, ruta } = await sinMarca(cuerpo.archivoId);
  return { archivoId: a.id, ...(await urlsSubida(ruta, true)) };
}

export async function confirmarMarca(cuerpo: Record<string, unknown>) {
  const { a, ruta } = await sinMarca(cuerpo.archivoId);
  // Comprueba que los dos archivos llegaron antes de cambiar lo que ve el público.
  for (const r of [ruta, rutaMini(ruta)]) {
    const resp = await db().leerObjeto(r, "bytes=0-0");
    await resp.body?.cancel();
    if (!resp.ok) throw new ErrorUsuario("La subida no terminó. Intenta de nuevo.");
  }
  await db().actualizar("archivos", a.id, { ruta, mime: a.clase === "video" ? "video/mp4" : "image/jpeg", tamano: Number(cuerpo.tamano) || a.tamano });
  await registrarBitacora(a.registro_id, "marca_de_agua", `${a.clase} · ${ahora().slice(0, 10)}`);
}
