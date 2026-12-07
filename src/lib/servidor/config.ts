import "server-only";

/**
 * Configuración del servidor. Sin variables de Supabase la app funciona en
 * "modo local" (datos en .datos-locales/), pensado solo para desarrollo.
 */
export const config = {
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  claveCifrado: process.env.DATA_ENCRYPTION_KEY ?? "",
  claveSesion: process.env.SESSION_SECRET ?? "",
  claveAdmin: process.env.ADMIN_PASSWORD ?? "",
  mostrarEjemplos: process.env.MOSTRAR_EJEMPLOS === "1",
  bucket: "privado",
};

export const modoLocal = !config.supabaseUrl || !config.supabaseServiceKey;

const enProduccion = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";

/** Falla de forma explícita si falta configuración en un despliegue real. */
export function exigirConfiguracion() {
  const faltan: string[] = [];
  if (enProduccion) {
    if (!config.supabaseUrl) faltan.push("SUPABASE_URL");
    if (!config.supabaseServiceKey) faltan.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (enProduccion || !modoLocal) {
    if (Buffer.from(config.claveCifrado, "base64").length !== 32) faltan.push("DATA_ENCRYPTION_KEY (32 bytes en base64)");
    if (config.claveSesion.length < 32) faltan.push("SESSION_SECRET (mínimo 32 caracteres)");
    if (config.claveAdmin.length < 12) faltan.push("ADMIN_PASSWORD (mínimo 12 caracteres)");
  }
  if (faltan.length) throw new Error(`Falta configuración del servidor: ${faltan.join(", ")}`);
}

/** Claves de desarrollo, solo en modo local. */
export function claveCifrado(): Buffer {
  exigirConfiguracion();
  if (config.claveCifrado) return Buffer.from(config.claveCifrado, "base64");
  return Buffer.alloc(32, 7);
}
export function claveSesion(): string {
  exigirConfiguracion();
  return config.claveSesion || "clave-de-sesion-solo-para-desarrollo-local";
}
export function claveAdmin(): string {
  exigirConfiguracion();
  return config.claveAdmin || "admin-local-123";
}
