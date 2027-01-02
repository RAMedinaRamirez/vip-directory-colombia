import "server-only";
import { headers } from "next/headers";
import { MAX_LOGO, TIPOS_LOGO } from "@/data/tiendas";
import { CONSENTIMIENTO_CORREO, MAX_FOTO, MAX_FOTOS, normalizarCorreo, type FotoNegocio, type FotosPublicas, type TablaNegocio } from "@/data/negocios";
import { ahora, db, nuevoId, type ContactoNegocio } from "./almacen";
import { cifrarTexto } from "./cifrado";
import { ErrorUsuario } from "./errores";
import { responder } from "./respuesta";
import { agenteCliente, esAdmin, ipCliente } from "./sesion";

/**
 * Lo común del registro público de negocios (sex shops y clubes), sin cuenta ni documentos.
 * Nunca crea ni modifica un perfil de persona (`registros`) y solo acepta un logo y fotos del local, que no se ven hasta que el administrador las aprueba.
 */

const POR_HORA = 3;
/** Tope de registros nuevos al día de cada tipo entre todas las conexiones: un abuso no debe llenar la página ni el panel. */
const POR_DIA = 30;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function recibirNegocio(req: Request, crear: (form: FormData, ip: string, agente: string) => Promise<unknown>) {
  return responder(async () => {
    const tamano = Number(req.headers.get("content-length"));
    if (!tamano || tamano > MAX_LOGO + (MAX_FOTOS + 1) * MAX_FOTO + 64 * 1024) throw new ErrorUsuario("Las imágenes pesan demasiado.");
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
  // El correo de contacto es privado salvo que quien registra marque la casilla para mostrarlo.
  c.correo = c.correoVisible === true ? c.contactoCorreo : "";
  if (c.correoVisible === true && !normalizarCorreo(c.correo)) throw new ErrorUsuario("Escribe el correo que quieres mostrar en el anuncio.");
  return c;
}

/** Quién registra y qué autorizó, listos para guardar. */
export function leerResponsable(c: Record<string, unknown>, autorizaciones: ReadonlyArray<{ id: string; texto: string; doc: string; version: string }>) {
  const correo = normalizarCorreo(c.contactoCorreo);
  if (correo === null) throw new ErrorUsuario("Revisa el correo de contacto.");
  const contacto: ContactoNegocio = { nombre: txt(c.contactoNombre, 80), correo };
  if (contacto.nombre.length < 3) throw new ErrorUsuario("Escribe el nombre de quien registra el negocio.");
  const acept = (c.aceptados ?? {}) as Record<string, unknown>;
  if (autorizaciones.some((x) => acept[x.id] !== true)) throw new ErrorUsuario("Para enviar el registro debes aceptar las tres autorizaciones.");
  const fecha = ahora();
  return {
    contacto_cifrado: cifrarTexto(JSON.stringify(contacto)),
    consentimientos: [...autorizaciones, ...(c.correoVisible === true ? [CONSENTIMIENTO_CORREO] : [])].map(({ id: clave, doc, version, texto }) => ({ clave, documento: doc, version, texto, registrado_en: fecha })),
  };
}

/** Tipo real de la imagen según sus primeros bytes; no se confía en lo que dice el navegador. */
function tipoImagen(b: Buffer): string | null {
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

interface Imagen { bytes: Buffer; mime: string }

async function leerImagen(archivo: FormDataEntryValue | undefined, nombre: string, max: number): Promise<Imagen | null> {
  if (!(archivo instanceof Blob) || !archivo.size) return null;
  if (archivo.size > max) throw new ErrorUsuario(`${nombre} pesa demasiado.`);
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const mime = tipoImagen(bytes);
  if (!mime || !TIPOS_LOGO.includes(mime)) throw new ErrorUsuario(`${nombre} debe ser una imagen PNG, JPG o WEBP.`);
  return { bytes, mime };
}

export interface ImagenesNegocio {
  logo: Imagen | null;
  fotos: Array<Imagen & { tipo: FotoNegocio["tipo"] }>;
}

/** Logo, fachada y fotos del formulario. Un negocio sin local no tiene fachada. */
export async function leerImagenes(form: FormData, conFachada: boolean): Promise<ImagenesNegocio> {
  const logos = form.getAll("logo");
  const fachadas = conFachada ? form.getAll("fachada") : [];
  const locales = form.getAll("foto");
  if (logos.length > 1) throw new ErrorUsuario("Solo se puede subir un logo.");
  if (fachadas.length > 1) throw new ErrorUsuario("Solo se puede subir una foto de la fachada.");
  if (locales.length > MAX_FOTOS) throw new ErrorUsuario(`Puedes subir hasta ${MAX_FOTOS} fotos del negocio.`);
  const fotos: ImagenesNegocio["fotos"] = [];
  for (const [tipo, archivos] of [["fachada", fachadas], ["local", locales]] as const) {
    for (const a of archivos) {
      const img = await leerImagen(a, tipo === "fachada" ? "La foto de la fachada" : "Una de las fotos", MAX_FOTO);
      if (img) fotos.push({ ...img, tipo });
    }
  }
  return { logo: await leerImagen(logos[0], "El logo", MAX_LOGO), fotos };
}

export function revisarLimites(previos: Array<{ creado: string; ip: string | null }>, ip: string) {
  const desde = (ms: number) => previos.filter((t) => Date.now() - Date.parse(t.creado) < ms);
  if (desde(3600_000).filter((t) => t.ip === ip).length >= POR_HORA) throw new ErrorUsuario("Demasiados registros desde tu conexión. Intenta más tarde.");
  if (desde(24 * 3600_000).length >= POR_DIA) throw new ErrorUsuario("En este momento no podemos recibir más registros. Intenta mañana.");
}

/** Sube las imágenes y guarda la fila; si algo falla, no deja archivos sueltos. */
export async function guardarConImagenes(tabla: TablaNegocio, id: string, { logo, fotos }: ImagenesNegocio, insertar: (campos: { logo_ruta: string | null; logo_mime: string | null; fotos: FotoNegocio[] }) => Promise<void>) {
  const extension = (mime: string) => mime.split("/")[1];
  const ruta = logo ? `${tabla}/${id}/logo.${extension(logo.mime)}` : null;
  const guardadas = fotos.map(({ tipo, mime }): FotoNegocio => {
    const foto = nuevoId();
    return { id: foto, tipo, ruta: `${tabla}/${id}/${foto}.${extension(mime)}`, mime, aprobada: false };
  });
  try {
    if (logo && ruta) await db().subirObjeto(ruta, logo.bytes, logo.mime);
    for (const [i, f] of guardadas.entries()) await db().subirObjeto(f.ruta, fotos[i].bytes, f.mime);
    await insertar({ logo_ruta: ruta, logo_mime: logo?.mime ?? null, fotos: guardadas });
  } catch (e) {
    const rutas = rutasDe({ logo_ruta: ruta, fotos: guardadas });
    if (rutas.length) await db().borrarObjetos(rutas).catch(() => {});
    throw e;
  }
}

/** Los anuncios de prueba usan imágenes incluidas en el sitio («/ejemplo/…»), que no están en el almacenamiento. */
const incluida = (ruta: string) => ruta.startsWith("/ejemplo/");

/** Todos los archivos de un negocio en el almacenamiento, para borrarlos con él. */
export const rutasDe = (n: { logo_ruta: string | null; fotos?: FotoNegocio[] }) => [n.logo_ruta, ...(n.fotos ?? []).map((f) => f.ruta)].filter((r) => !!r && !incluida(r)) as string[];

export const urlFoto = (tabla: TablaNegocio, id: string, f: FotoNegocio) => (incluida(f.ruta) ? f.ruta : `/api/negocios/${tabla}/${id}/${f.id}`);
export const urlLogo = (tabla: TablaNegocio, n: { id: string; logo_ruta: string | null }) => (n.logo_ruta ? (incluida(n.logo_ruta) ? n.logo_ruta : `/api/${tabla}/logo/${n.id}`) : undefined);

export function fotosPublicas(tabla: TablaNegocio, n: { id: string; fotos?: FotoNegocio[] }): FotosPublicas {
  const urls = (tipo: FotoNegocio["tipo"]) => (n.fotos ?? []).filter((f) => f.aprobada && f.tipo === tipo).map((f) => urlFoto(tabla, n.id, f));
  return { fachada: urls("fachada")[0], fotos: urls("local") };
}

export async function buscarNegocio(tabla: TablaNegocio, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return undefined;
  const [n] = tabla === "tiendas" ? await db().buscar("tiendas", { id }) : await db().buscar("clubes", { id });
  return n;
}

const noEncontrado = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });

async function servirImagen(ruta: string, mime: string, publico: boolean) {
  if (!publico && !(await esAdmin())) return noEncontrado();
  const origen = await db().leerObjeto(ruta);
  if (!origen.ok) return noEncontrado();
  return new Response(origen.body, {
    headers: { "Content-Type": mime, "Cache-Control": publico ? "public, max-age=3600" : "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

const visible = (n: { estado: string }) => n.estado === "aprobado" || n.estado === "publicado";

export async function servirLogo(tabla: TablaNegocio, id: string) {
  const n = await buscarNegocio(tabla, id);
  return n?.logo_ruta && n.logo_mime ? servirImagen(n.logo_ruta, n.logo_mime, visible(n)) : noEncontrado();
}

export async function servirFoto(tabla: string, id: string, foto: string) {
  if (tabla !== "tiendas" && tabla !== "clubes") return noEncontrado();
  const n = await buscarNegocio(tabla, id);
  const f = n?.fotos?.find((x) => x.id === foto);
  return n && f ? servirImagen(f.ruta, f.mime, visible(n) && f.aprobada) : noEncontrado();
}
