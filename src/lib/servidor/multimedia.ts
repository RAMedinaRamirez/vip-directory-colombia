import "server-only";
import { rutaMarcada, rutaMini, tieneMarca } from "@/lib/medios";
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
  const [url, urlMini] = await Promise.all([db().urlSubida(ruta, reemplazar), tieneMarca(ruta) ? db().urlSubida(rutaMini(ruta), reemplazar) : undefined]);
  return { url, urlMini };
}

/* ── Poner la marca a archivos que se subieron sin ella (desde el administrador) ── */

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
