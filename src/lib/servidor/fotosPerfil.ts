import "server-only";
import { LIMITES, TIPOS_FOTO, TIPOS_VIDEO } from "@/data/consentimientos";
import { ahora, db, nuevoId, registrarBitacora, type Archivo, type Registro } from "./almacen";
import { exigirCuenta } from "./cuentas";
import { ErrorUsuario } from "./errores";
import { miRegistro } from "./registros";

/**
 * Fotos y videos desde «Mi perfil».
 * - En un perfil publicado, lo nuevo queda «pendiente» (oculto al público) hasta que el administrador apruebe los cambios.
 * - Borrar y elegir portada se aplican de inmediato: la modelo siempre puede retirar su contenido.
 */

export interface MedioPropio {
  id: string;
  tipo: "foto" | "video";
  pendiente: boolean;
  portada: boolean;
}

const esMedio = (a: Archivo) => a.clase === "foto" || a.clase === "video";
const extension: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

async function miPerfilEditable() {
  const cuenta = await exigirCuenta();
  const r = await miRegistro(cuenta.id);
  if (!r) throw new ErrorUsuario("Aún no tienes un perfil registrado.");
  if (r.estado === "retirado") throw new ErrorUsuario("Tu perfil fue retirado. Escríbenos desde Ayuda.");
  return r;
}

async function mediosDe(registroId: string) {
  return (await db().buscar("archivos", { registro_id: registroId })).filter(esMedio).sort((a, b) => a.orden - b.orden);
}

/** Lista para mostrar en «Mi perfil» (solo archivos terminados de subir). */
export async function misMedios(r: Registro): Promise<MedioPropio[]> {
  const lista = (await mediosDe(r.id)).filter((a) => a.subido);
  const portada = lista.find((a) => a.clase === "foto" && !a.pendiente) ?? lista.find((a) => a.clase === "foto");
  return lista.map((a) => ({ id: a.id, tipo: a.clase as "foto" | "video", pendiente: !!a.pendiente, portada: a.id === portada?.id }));
}

async function propio(r: Registro, archivoId: unknown) {
  const [a] = await db().buscar("archivos", { id: String(archivoId), registro_id: r.id });
  if (!a || !esMedio(a)) throw new ErrorUsuario("Archivo no encontrado.");
  return a;
}

/** Marca el registro con cambios por revisar para que aparezca en la lista del administrador. */
async function marcarCambios(r: Registro) {
  await db().actualizar("registros", r.id, { perfil_pendiente: r.perfil_pendiente ?? r.perfil, cambios_en: ahora() });
}

export async function prepararFoto(cuerpo: Record<string, unknown>) {
  const r = await miPerfilEditable();
  const mime = String(cuerpo.mime);
  const tamano = Number(cuerpo.tamano);
  const esFoto = TIPOS_FOTO.includes(mime);
  if (!esFoto && !TIPOS_VIDEO.includes(mime)) throw new ErrorUsuario("Formato no permitido. Usa JPG, PNG, WEBP, MP4 o MOV.");
  if (!(tamano > 0) || tamano > (esFoto ? LIMITES.mbFoto : LIMITES.mbVideo) * 1024 * 1024) {
    throw new ErrorUsuario(`El archivo supera ${esFoto ? LIMITES.mbFoto : LIMITES.mbVideo} MB.`);
  }
  const todos = await mediosDe(r.id);
  // Subidas que empezaron hace más de una hora y nunca terminaron.
  const colgados = todos.filter((a) => !a.subido && Date.now() - Date.parse(a.creado) > 3600_000);
  if (colgados.length) {
    await db().borrarObjetos(colgados.map((a) => a.ruta)).catch(() => {});
    for (const a of colgados) await db().borrar("archivos", a.id);
  }
  const clase = esFoto ? "foto" : "video";
  const mismos = todos.filter((a) => a.clase === clase && !colgados.includes(a));
  if (mismos.length >= (esFoto ? LIMITES.fotos : LIMITES.videos)) {
    throw new ErrorUsuario(esFoto ? `Puedes tener hasta ${LIMITES.fotos} fotos.` : `Puedes tener hasta ${LIMITES.videos} videos.`);
  }
  const archivoId = nuevoId();
  const ruta = `multimedia/${r.id}/${archivoId}.${extension[mime]}`;
  const orden = Math.max(0, ...todos.map((a) => a.orden)) + 1;
  await db().insertar("archivos", [{
    id: archivoId, registro_id: r.id, clase, ruta, mime, tamano, orden, subido: false, cifrado: false, creado: ahora(),
    // Solo se oculta si el perfil ya está publicado; si está en revisión, el administrador lo revisa con todo lo demás.
    ...(r.estado === "aprobado" ? { pendiente: true } : {}),
  }]);
  return { archivoId, url: await db().urlSubida(ruta) };
}

export async function confirmarFoto(cuerpo: Record<string, unknown>) {
  const r = await miPerfilEditable();
  const a = await propio(r, cuerpo.archivoId);
  await db().actualizar("archivos", a.id, { subido: true });
  if (a.pendiente) await marcarCambios(r);
  await registrarBitacora(r.id, a.clase === "foto" ? "foto_agregada" : "video_agregado", a.pendiente ? "Espera revisión" : "");
}

export async function borrarFoto(cuerpo: Record<string, unknown>) {
  const r = await miPerfilEditable();
  const a = await propio(r, cuerpo.archivoId);
  if (a.clase === "foto" && a.subido) {
    const fotos = (await mediosDe(r.id)).filter((x) => x.clase === "foto" && x.subido && x.id !== a.id);
    const visibles = fotos.filter((x) => !x.pendiente);
    if (!fotos.length || (r.estado === "aprobado" && !visibles.length)) {
      throw new ErrorUsuario("Tu perfil necesita al menos una foto publicada. Sube otra y espera a que la aprobemos antes de borrar esta.");
    }
  }
  await db().borrarObjetos([a.ruta]).catch(() => {});
  await db().borrar("archivos", a.id);
  // Si ya no quedan fotos nuevas por revisar ni cambios de texto, se quita el aviso del administrador.
  const quedan = (await mediosDe(r.id)).some((x) => x.pendiente);
  if (!quedan && r.perfil_pendiente && JSON.stringify(r.perfil_pendiente) === JSON.stringify(r.perfil)) {
    await db().actualizar("registros", r.id, { perfil_pendiente: null });
  }
  await registrarBitacora(r.id, a.clase === "foto" ? "foto_borrada" : "video_borrado");
}

export async function elegirPortada(cuerpo: Record<string, unknown>) {
  const r = await miPerfilEditable();
  const a = await propio(r, cuerpo.archivoId);
  if (a.clase !== "foto") throw new ErrorUsuario("La portada debe ser una foto.");
  if (a.pendiente) throw new ErrorUsuario("Esta foto aún está en revisión. Podrás ponerla de portada cuando la aprobemos.");
  const resto = (await mediosDe(r.id)).filter((x) => x.id !== a.id);
  await db().actualizar("archivos", a.id, { orden: 0 });
  for (const [i, x] of resto.entries()) if (x.orden !== i + 1) await db().actualizar("archivos", x.id, { orden: i + 1 });
  await registrarBitacora(r.id, "portada_cambiada");
}

/** El administrador aprueba los cambios: lo nuevo se vuelve público. */
export async function publicarPendientes(registroId: string) {
  for (const a of await mediosDe(registroId)) if (a.pendiente) await db().actualizar("archivos", a.id, { pendiente: false });
}

/** El administrador rechaza los cambios: lo nuevo se borra. */
export async function descartarPendientes(registroId: string) {
  const pend = (await mediosDe(registroId)).filter((a) => a.pendiente);
  if (!pend.length) return;
  await db().borrarObjetos(pend.map((a) => a.ruta)).catch(() => {});
  for (const a of pend) await db().borrar("archivos", a.id);
}
