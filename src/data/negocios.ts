/** Lo común de los negocios que se registran (sex shops y clubes): fotos del local y correo público. */

export type TablaNegocio = "tiendas" | "clubes";

/** Además de la foto de la fachada. */
export const MAX_FOTOS = 5;
export const MAX_FOTO = 1024 * 1024;

/** Foto guardada. No se ve en la página hasta que el administrador la aprueba. */
export interface FotoNegocio {
  id: string;
  tipo: "fachada" | "local";
  ruta: string;
  mime: string;
  aprobada: boolean;
}

/** Lo que se muestra: solo fotos aprobadas. */
export interface FotosPublicas {
  fachada?: string;
  fotos?: string[];
}

export const CONSENTIMIENTO_CORREO = { id: "correo_visible", texto: "Mostrar este correo en el anuncio para que los clientes me escriban.", doc: "Autorización para publicar el correo", version: "v1.0" } as const;

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Correo en minúsculas; vacío si no hay y `null` si no es válido. */
export function normalizarCorreo(v: unknown): string | null {
  const t = typeof v === "string" ? v.trim().slice(0, 120).toLowerCase() : "";
  return !t || CORREO.test(t) ? t : null;
}
