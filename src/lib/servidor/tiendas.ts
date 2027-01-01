import "server-only";
import { consentimientosTienda, MAX_LOGO, TIPOS_LOGO, validarTienda, type TiendaPublica } from "@/data/tiendas";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type ContactoTienda, type Tienda } from "./almacen";
import { avisarTienda } from "./avisosAdmin";
import { cifrarTexto } from "./cifrado";
import { ErrorUsuario } from "./errores";

/**
 * Registro de sex shops. Se publican al enviarse, sin aprobación (decisión del dueño); el administrador puede ocultarlas o eliminarlas.
 * No pide cuenta ni documentos, así que solo escribe en la tabla `tiendas`:
 * nunca crea ni modifica un perfil de persona (`registros`) y el único archivo que acepta es un logo.
 */

const POR_HORA = 3;
/** Tope de tiendas nuevas al día entre todas las conexiones: se publican solas, así que un abuso no debe llenar la página. */
const POR_DIA = 30;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Tipo real de la imagen según sus primeros bytes; no se confía en lo que dice el navegador. */
function tipoImagen(b: Buffer): string | null {
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function crearTienda(form: FormData, ip: string, agente: string) {
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(String(form.get("datos") ?? ""));
    if (!c || typeof c !== "object") throw new Error();
  } catch {
    throw new ErrorUsuario("Solicitud no válida.");
  }
  // Campo invisible: una persona nunca lo llena.
  if (c.empresa_fax) throw new ErrorUsuario("No pudimos recibir el registro.");

  const v = validarTienda(c);
  if ("error" in v) throw new ErrorUsuario(v.error);
  const { tienda: datos } = v;

  const contacto: ContactoTienda = { nombre: txt(c.contactoNombre, 80), correo: txt(c.contactoCorreo, 120).toLowerCase() };
  if (contacto.nombre.length < 3) throw new ErrorUsuario("Escribe el nombre de quien registra la tienda.");
  if (contacto.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contacto.correo)) throw new ErrorUsuario("Revisa el correo de contacto.");
  const acept = (c.aceptados ?? {}) as Record<string, unknown>;
  if (consentimientosTienda.some((x) => acept[x.id] !== true)) throw new ErrorUsuario("Para enviar el registro debes aceptar las tres autorizaciones.");

  const archivos = form.getAll("logo");
  if (archivos.length > 1) throw new ErrorUsuario("Solo se puede subir un logo.");
  const archivo = archivos[0];
  let logo: { bytes: Buffer; mime: string } | null = null;
  if (archivo instanceof Blob && archivo.size) {
    if (archivo.size > MAX_LOGO) throw new ErrorUsuario("El logo pesa demasiado.");
    const bytes = Buffer.from(await archivo.arrayBuffer());
    const mime = tipoImagen(bytes);
    if (!mime || !TIPOS_LOGO.includes(mime)) throw new ErrorUsuario("El logo debe ser una imagen PNG, JPG o WEBP.");
    logo = { bytes, mime };
  }

  const todas = await db().buscar("tiendas", {}, { campo: "creado", desc: true });
  const desde = (ms: number) => todas.filter((t) => Date.now() - Date.parse(t.creado) < ms);
  if (desde(3600_000).filter((t) => t.ip === ip).length >= POR_HORA) throw new ErrorUsuario("Demasiados registros desde tu conexión. Intenta más tarde.");
  if (desde(24 * 3600_000).length >= POR_DIA) throw new ErrorUsuario("En este momento no podemos recibir más tiendas. Intenta mañana.");
  const base = slugify(datos.nombre);
  // Una tienda que el administrador ocultó no vuelve a publicarse con solo registrarse otra vez.
  if (todas.some((t) => t.estado !== "aprobado" && t.datos.whatsapp === datos.whatsapp)) throw new ErrorUsuario("No pudimos publicar esta tienda. Escríbenos desde Ayuda.");
  if (todas.some((t) => t.datos.whatsapp === datos.whatsapp && slugify(t.datos.nombre) === base)) throw new ErrorUsuario("Esta tienda ya está publicada. Para cambiar sus datos, escríbenos desde Ayuda.");
  let slug = base;
  for (let i = 2; (await db().buscar("tiendas", { slug })).length; i++) slug = `${base}-${i}`;

  const id = nuevoId();
  const logoRuta = logo ? `tiendas/${id}/logo.${logo.mime.split("/")[1]}` : null;
  if (logo && logoRuta) await db().subirObjeto(logoRuta, logo.bytes, logo.mime);
  const fecha = ahora();
  const fila: Tienda = {
    id, creado: fecha, estado: "aprobado", slug, datos,
    contacto_cifrado: cifrarTexto(JSON.stringify(contacto)),
    consentimientos: consentimientosTienda.map(({ id: clave, doc, version, texto }) => ({ clave, documento: doc, version, texto, registrado_en: fecha })),
    logo_ruta: logoRuta, logo_mime: logo?.mime ?? null,
    revisado_en: null, revisado_por: null, publicado_en: fecha, motivo: null, ip, user_agent: agente,
  };
  try {
    await db().insertar("tiendas", [fila]);
  } catch (e) {
    if (logoRuta) await db().borrarObjetos([logoRuta]).catch(() => {});
    throw e;
  }
  await registrarBitacora(null, "tienda_publicada", `${slug} · sin revisión · IP ${ip}`);
  await avisarTienda(datos.nombre);
  return { ok: true, slug };
}

const publica = (t: Tienda): TiendaPublica => ({ ...t.datos, slug: t.slug, logo: t.logo_ruta ? `/api/tiendas/logo/${t.id}` : undefined });

/** Tiendas publicadas: todas menos las que ocultó el administrador. */
export async function tiendasPublicas(): Promise<TiendaPublica[]> {
  return (await db().buscar("tiendas", { estado: "aprobado" }, { campo: "publicado_en", desc: true })).map(publica);
}

export async function tiendaPublica(slug: string): Promise<TiendaPublica | null> {
  const [t] = await db().buscar("tiendas", { slug, estado: "aprobado" });
  return t ? publica(t) : null;
}
