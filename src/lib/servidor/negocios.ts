import "server-only";
import { headers } from "next/headers";
import { MAX_LOGO, TIPOS_LOGO } from "@/data/tiendas";
import { ahora, db, type ContactoNegocio } from "./almacen";
import { cifrarTexto } from "./cifrado";
import { ErrorUsuario } from "./errores";
import { responder } from "./respuesta";
import { agenteCliente, esAdmin, ipCliente } from "./sesion";

/**
 * Lo común del registro público de negocios (sex shops y clubes), sin cuenta ni documentos.
 * Nunca crea ni modifica un perfil de persona (`registros`) y el único archivo que acepta es un logo.
 */

const POR_HORA = 3;
/** Tope de registros nuevos al día de cada tipo entre todas las conexiones: un abuso no debe llenar la página ni el panel. */
const POR_DIA = 30;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function recibirNegocio(req: Request, crear: (form: FormData, ip: string, agente: string) => Promise<unknown>) {
  return responder(async () => {
    const tamano = Number(req.headers.get("content-length"));
    if (!tamano || tamano > MAX_LOGO + 64 * 1024) throw new ErrorUsuario("El logo pesa demasiado.");
    const form = await req.formData().catch(() => { throw new ErrorUsuario("Solicitud no válida."); });
    // La IP que pone Cloudflare no la puede falsear quien envía el formulario.
    const ip = (await headers()).get("cf-connecting-ip") || (await ipCliente());
    return crear(form, ip, await agenteCliente());
  });
}

export function leerDatos(form: FormData): Record<string, unknown> {
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(String(form.get("datos") ?? ""));
    if (!c || typeof c !== "object") throw new Error();
  } catch {
    throw new ErrorUsuario("Solicitud no válida.");
  }
  // Campo invisible: una persona nunca lo llena.
  if (c.empresa_fax) throw new ErrorUsuario("No pudimos recibir el registro.");
  return c;
}

/** Quién registra y qué autorizó, listos para guardar. */
export function leerResponsable(c: Record<string, unknown>, autorizaciones: ReadonlyArray<{ id: string; texto: string; doc: string; version: string }>) {
  const contacto: ContactoNegocio = { nombre: txt(c.contactoNombre, 80), correo: txt(c.contactoCorreo, 120).toLowerCase() };
  if (contacto.nombre.length < 3) throw new ErrorUsuario("Escribe el nombre de quien registra el negocio.");
  if (contacto.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contacto.correo)) throw new ErrorUsuario("Revisa el correo de contacto.");
  const acept = (c.aceptados ?? {}) as Record<string, unknown>;
  if (autorizaciones.some((x) => acept[x.id] !== true)) throw new ErrorUsuario("Para enviar el registro debes aceptar las tres autorizaciones.");
  const fecha = ahora();
  return {
    contacto_cifrado: cifrarTexto(JSON.stringify(contacto)),
    consentimientos: autorizaciones.map(({ id: clave, doc, version, texto }) => ({ clave, documento: doc, version, texto, registrado_en: fecha })),
  };
}

/** Tipo real de la imagen según sus primeros bytes; no se confía en lo que dice el navegador. */
function tipoImagen(b: Buffer): string | null {
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function leerLogo(form: FormData): Promise<{ bytes: Buffer; mime: string } | null> {
  const archivos = form.getAll("logo");
  if (archivos.length > 1) throw new ErrorUsuario("Solo se puede subir un logo.");
  const archivo = archivos[0];
  if (!(archivo instanceof Blob) || !archivo.size) return null;
  if (archivo.size > MAX_LOGO) throw new ErrorUsuario("El logo pesa demasiado.");
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const mime = tipoImagen(bytes);
  if (!mime || !TIPOS_LOGO.includes(mime)) throw new ErrorUsuario("El logo debe ser una imagen PNG, JPG o WEBP.");
  return { bytes, mime };
}

export function revisarLimites(previos: Array<{ creado: string; ip: string | null }>, ip: string) {
  const desde = (ms: number) => previos.filter((t) => Date.now() - Date.parse(t.creado) < ms);
  if (desde(3600_000).filter((t) => t.ip === ip).length >= POR_HORA) throw new ErrorUsuario("Demasiados registros desde tu conexión. Intenta más tarde.");
  if (desde(24 * 3600_000).length >= POR_DIA) throw new ErrorUsuario("En este momento no podemos recibir más registros. Intenta mañana.");
}

/** Sube el logo (si hay) y guarda la fila; si la fila falla, no deja el archivo suelto. */
export async function guardarConLogo(carpeta: "tiendas" | "clubes", id: string, logo: { bytes: Buffer; mime: string } | null, insertar: (logo: { logo_ruta: string | null; logo_mime: string | null }) => Promise<void>) {
  const ruta = logo ? `${carpeta}/${id}/logo.${logo.mime.split("/")[1]}` : null;
  if (logo && ruta) await db().subirObjeto(ruta, logo.bytes, logo.mime);
  try {
    await insertar({ logo_ruta: ruta, logo_mime: logo?.mime ?? null });
  } catch (e) {
    if (ruta) await db().borrarObjetos([ruta]).catch(() => {});
    throw e;
  }
}

export async function servirLogo(tabla: "tiendas" | "clubes", id: string) {
  const noEncontrado = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[0-9a-f-]{36}$/.test(id)) return noEncontrado();
  const [n] = tabla === "tiendas" ? await db().buscar("tiendas", { id }) : await db().buscar("clubes", { id });
  if (!n?.logo_ruta || !n.logo_mime) return noEncontrado();
  const publico = n.estado === "aprobado" || n.estado === "publicado";
  if (!publico && !(await esAdmin())) return noEncontrado();
  const origen = await db().leerObjeto(n.logo_ruta);
  if (!origen.ok) return noEncontrado();
  return new Response(origen.body, {
    headers: { "Content-Type": n.logo_mime, "Cache-Control": publico ? "public, max-age=3600" : "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
