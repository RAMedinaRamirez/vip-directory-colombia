import { ciudadValida } from "./colombia";
import { VERSION_PRIVACIDAD, VERSION_TERMINOS } from "./legal";
import { normalizarCorreo, type FotosPublicas } from "./negocios";
import { normalizarTelefono } from "@/lib/telefono";
import { slugify } from "@/lib/slug";

/** Sex shops: son tiendas, no personas. Tienen su propia tabla y su propia página. */

/** Un solo formulario para sex shops y clubes. */
export const RUTA_REGISTRO_NEGOCIO = "/registrar-negocio";
export const RUTA_REGISTRO_TIENDA = `${RUTA_REGISTRO_NEGOCIO}?tipo=tienda`;
export const RUTA_TIENDAS = "/sex-shops";

export const productosTienda = [
  "Juguetes", "Lencería", "Lubricantes y aceites", "Bienestar sexual", "BDSM y fetiche", "Disfraces", "Juegos de pareja", "Regalos y despedidas",
] as const;

export const modalidades = [
  { clave: "fisica", titulo: "Tiene local físico", texto: "Los clientes pueden visitar la tienda." },
  { clave: "virtual", titulo: "Solo es virtual", texto: "Vende por internet, sin local abierto al público." },
] as const;
export type Modalidad = (typeof modalidades)[number]["clave"];

export const envios = [
  { clave: "nacional", texto: "A todo el país" },
  { clave: "ciudad", texto: "Solo en su ciudad" },
  { clave: "no", texto: "No hace envíos" },
] as const;
export type Envios = (typeof envios)[number]["clave"];

/** Lo que se publica de la tienda. No hay edad, medidas ni servicios. */
export interface DatosTienda {
  nombre: string;
  descripcion: string;
  productos: string[];
  modalidad: Modalidad;
  departamento: string;
  ciudad: string;
  /** Solo con local físico. */
  direccion: string;
  horario: string;
  envios: Envios;
  whatsapp: string;
  telefono: string;
  sitio: string;
  instagram: string;
  /** Solo si quien registra marcó que se puede mostrar. */
  correo?: string;
}

/** Tienda aprobada, lista para mostrar. */
export type TiendaPublica = DatosTienda & FotosPublicas & { slug: string; logo?: string };

export const consentimientosTienda = [
  { id: "representa", texto: "Soy mayor de 18 años y estoy autorizado para registrar esta tienda y usar su logo y sus fotos.", doc: "Declaración de representación de la tienda", version: "v1.1" },
  { id: "solo_tienda", texto: "Este registro es de una tienda de productos. No anuncia ni muestra personas, no ofrece servicios personales y solo vende a mayores de 18 años.", doc: "Declaración de tienda de productos", version: "v1.1" },
  { id: "datos", texto: "Acepto los Términos y condiciones y autorizo el tratamiento de los datos de contacto según la Política de privacidad.", doc: "Términos y Política de tratamiento de datos", version: `${VERSION_TERMINOS} / ${VERSION_PRIVACIDAD}` },
] as const;

export const TIPOS_LOGO = ["image/png", "image/jpeg", "image/webp"];
export const MAX_LOGO = 1024 * 1024;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Solo direcciones web públicas (http o https). Acepta «mitienda.com». */
export function normalizarSitio(v: unknown): string | null {
  const t = txt(v, 200);
  if (!t) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href.replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

/** Usuario de Instagram a partir de «@usuario» o del enlace. `null` si no es válido. */
export function normalizarInstagram(v: unknown): string | null {
  const u = txt(v, 80).replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
  return !u || /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : null;
}

/** Teléfono para llamar. Un fijo con indicativo (601…) también es válido. `null` si no es válido. */
export function normalizarFijo(v: unknown): string | null {
  const t = txt(v, 20);
  const n = t.replace(/[^\d+]/g, "");
  return !t || /^\+?\d{7,15}$/.test(n) ? n : null;
}

/** Limpia y valida lo que llega del formulario. La usan el navegador y el servidor; lo que no está aquí se descarta. */
export function validarTienda(c: Record<string, unknown>): { error: string } | { tienda: DatosTienda } {
  const nombre = txt(c.nombre, 60);
  const descripcion = txt(c.descripcion, 500);
  if (slugify(nombre).length < 2) return { error: "Escribe el nombre de la tienda." };
  if (descripcion.length < 20) return { error: "Cuenta en una o dos frases qué vende la tienda (mínimo 20 letras)." };
  const modalidad = modalidades.find((m) => m.clave === c.modalidad)?.clave;
  if (!modalidad) return { error: "Indica si la tienda tiene local físico o solo es virtual." };
  const departamento = txt(c.departamento, 60);
  const ciudad = txt(c.ciudad, 60);
  if (!ciudadValida(departamento, ciudad)) return { error: "Elige el departamento y la ciudad de la lista." };
  const direccion = modalidad === "fisica" ? txt(c.direccion, 120) : "";
  if (modalidad === "fisica" && direccion.length < 5) return { error: "Escribe la dirección del local." };
  const envio = envios.find((e) => e.clave === c.envios)?.clave;
  if (!envio || (modalidad === "virtual" && envio === "no")) return { error: "Indica a dónde hace envíos la tienda." };
  const whatsapp = normalizarTelefono(c.whatsapp);
  if (!whatsapp) return { error: "Revisa el WhatsApp de la tienda." };
  const telefono = normalizarFijo(c.telefono);
  if (telefono === null) return { error: "Revisa el teléfono de la tienda." };
  const sitio = normalizarSitio(c.sitio);
  if (sitio === null) return { error: "Revisa la dirección de la página web." };
  const instagram = normalizarInstagram(c.instagram);
  if (instagram === null) return { error: "Revisa el usuario de Instagram." };
  const correo = normalizarCorreo(c.correo);
  if (correo === null) return { error: "Revisa el correo." };
  const productos = Array.isArray(c.productos) ? productosTienda.filter((p) => (c.productos as unknown[]).includes(p)) : [];
  return {
    tienda: {
      nombre, descripcion, productos, modalidad, departamento, ciudad, direccion,
      horario: modalidad === "fisica" ? txt(c.horario, 80) : "", envios: envio, whatsapp, telefono, sitio, instagram, correo,
    },
  };
}
