import { VERSION_PRIVACIDAD, VERSION_TERMINOS } from "./legal";

/** Autorizaciones del registro. Cambiar la versión cuando cambie el texto. */
export const consentimientos = [
  { id: "mayoria", texto: "Declaro bajo gravedad de juramento que soy mayor de 18 años.", doc: "Declaración de mayoría de edad", version: "v1.0" },
  { id: "datos", texto: "Autorizo el tratamiento de mis datos personales, incluidos mis datos sensibles (documento de identidad y fotografía de mi rostro para verificar mi identidad y edad), conforme a la Ley 1581 de 2012 y la Política de privacidad. Sé que entregar datos sensibles es facultativo.", doc: "Política de tratamiento de datos", version: VERSION_PRIVACIDAD },
  { id: "fotos", texto: "Autorizo la publicación de las fotografías que apruebe en mi perfil.", doc: "Autorización de publicación de fotografías", version: "v1.0" },
  { id: "videos", texto: "Autorizo la publicación de los videos que apruebe en mi perfil.", doc: "Autorización de publicación de videos", version: "v1.0" },
  { id: "terminos", texto: "Acepto los Términos y condiciones del directorio.", doc: "Términos y condiciones", version: VERSION_TERMINOS },
  { id: "voluntaria", texto: "Declaro que participo de forma libre y voluntaria, sin presión de terceros, y que puedo retirar mi perfil cuando quiera.", doc: "Declaración de participación voluntaria", version: "v1.0" },
] as const;

/** Límites de carga (también los valida el servidor). */
export const LIMITES = { fotos: 20, videos: 5, mbFoto: 10, mbVideo: 100, mbDocumento: 4 };
export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const TIPOS_VIDEO = ["video/mp4", "video/quicktime"];

export function calcularEdad(fecha: string, hoy = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const [a, m, d] = fecha.split("-").map(Number);
  let edad = hoy.getFullYear() - a;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
  return edad;
}
