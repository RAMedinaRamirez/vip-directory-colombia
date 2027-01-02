import { ciudadValida } from "./colombia";
import { VERSION_PRIVACIDAD, VERSION_TERMINOS } from "./legal";
import { normalizarCorreo, type FotosPublicas } from "./negocios";
import { normalizarFijo, normalizarInstagram, normalizarSitio, RUTA_REGISTRO_NEGOCIO } from "./tiendas";
import { normalizarTelefono } from "@/lib/telefono";
import { slugify } from "@/lib/slug";

/**
 * Clubes y reservados: son establecimientos, no personas. Se registran con el mismo formulario de los sex shops y el
 * administrador los publica. Llevan información, logo y fotos del local: nunca fotos ni perfiles de quienes trabajan allí.
 */

export const RUTA_CLUBES = "/clubes";
export const RUTA_REGISTRO_CLUB = `${RUTA_REGISTRO_NEGOCIO}?tipo=club`;

export const tiposClub = [
  { clave: "club", texto: "Club" },
  { clave: "reservado", texto: "Reservado" },
  { clave: "ambos", texto: "Club con reservados" },
] as const;
export type TipoClub = (typeof tiposClub)[number]["clave"];

export const textoTipo = (t: TipoClub) => tiposClub.find((x) => x.clave === t)?.texto ?? "";

export interface DatosClub {
  nombre: string;
  tipo: TipoClub;
  descripcion: string;
  departamento: string;
  ciudad: string;
  direccion: string;
  horario: string;
  whatsapp: string;
  telefono: string;
  sitio: string;
  instagram: string;
  /** Solo si quien registra marcó que se puede mostrar. */
  correo?: string;
}

export type ClubPublico = DatosClub & FotosPublicas & { slug: string; logo?: string };

export const consentimientosClub = [
  { id: "representa", texto: "Soy mayor de 18 años y estoy autorizado para registrar este lugar y usar su logo y sus fotos.", doc: "Declaración de representación del lugar", version: "v1.1" },
  { id: "solo_lugar", texto: "Este registro es de un establecimiento. No anuncia ni muestra personas, no ofrece servicios personales y en el lugar no entran ni trabajan menores de 18 años.", doc: "Declaración de establecimiento", version: "v1.1" },
  { id: "datos", texto: "Acepto los Términos y condiciones y autorizo el tratamiento de los datos de contacto según la Política de privacidad.", doc: "Términos y Política de tratamiento de datos", version: `${VERSION_TERMINOS} / ${VERSION_PRIVACIDAD}` },
] as const;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Limpia y valida el formulario público y el del panel. Lo que no está aquí se descarta. */
export function validarClub(c: Record<string, unknown>): { error: string } | { club: DatosClub } {
  const nombre = txt(c.nombre, 60);
  if (slugify(nombre).length < 2) return { error: "Escribe el nombre del lugar." };
  const tipo = tiposClub.find((t) => t.clave === c.tipo)?.clave;
  if (!tipo) return { error: "Elige si es un club, un reservado o los dos." };
  const descripcion = txt(c.descripcion, 500);
  if (descripcion.length < 20) return { error: "Describe el lugar en una o dos frases (mínimo 20 letras)." };
  const departamento = txt(c.departamento, 60);
  const ciudad = txt(c.ciudad, 60);
  if (!ciudadValida(departamento, ciudad)) return { error: "Elige el departamento y la ciudad de la lista." };
  const direccion = txt(c.direccion, 120);
  if (direccion.length < 5) return { error: "Escribe la dirección del lugar." };
  const whatsapp = normalizarTelefono(c.whatsapp);
  if (!whatsapp && txt(c.whatsapp, 20)) return { error: "Revisa el WhatsApp." };
  const telefono = normalizarFijo(c.telefono);
  if (telefono === null) return { error: "Revisa el teléfono." };
  const sitio = normalizarSitio(c.sitio);
  if (sitio === null) return { error: "Revisa la dirección de la página web." };
  const instagram = normalizarInstagram(c.instagram);
  if (instagram === null) return { error: "Revisa el usuario de Instagram." };
  const correo = normalizarCorreo(c.correo);
  if (correo === null) return { error: "Revisa el correo." };
  if (!whatsapp && !telefono && !sitio && !instagram && !correo) return { error: "Agrega al menos un medio de contacto." };
  return { club: { nombre, tipo, descripcion, departamento, ciudad, direccion, horario: txt(c.horario, 80), whatsapp, telefono, sitio, instagram, correo } };
}
