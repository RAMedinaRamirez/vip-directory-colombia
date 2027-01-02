import "server-only";
import { createHash } from "node:crypto";

/**
 * Configuración del servidor. Sin variables de Supabase la app funciona en
 * "modo local" (datos en .datos-locales/), pensado solo para desarrollo.
 */
/** Se lee en cada uso: en Cloudflare Workers las variables llegan con la petición. */
export const config = {
  get supabaseUrl() { return process.env.SUPABASE_URL ?? ""; },
  get supabaseServiceKey() { return process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""; },
  get claveCifrado() { return process.env.DATA_ENCRYPTION_KEY ?? ""; },
  get claveSesion() { return process.env.SESSION_SECRET ?? ""; },
  get claveAdmin() { return process.env.ADMIN_PASSWORD ?? ""; },
  get mostrarEjemplos() { return process.env.MOSTRAR_EJEMPLOS === "1"; },
  get resendKey() { return process.env.RESEND_API_KEY ?? ""; },
  /** Ej.: "VIP Directory <no-responder@tudominio.com>" */
  get correoRemitente() { return process.env.CORREO_REMITENTE ?? ""; },
  /** Dirección pública del sitio, para los enlaces de los correos. */
  get sitioUrl() { return (process.env.SITIO_URL || "https://directoriovip.com").replace(/\/$/, ""); },
  /** Ingreso con Google, solo para clientes que escriben reseñas. Sin las dos claves el botón no aparece. */
  get googleId() { return (process.env.GOOGLE_CLIENT_ID ?? "").trim(); },
  get googleSecreto() { return (process.env.GOOGLE_CLIENT_SECRET ?? "").trim(); },
  get twilioSid() { return process.env.TWILIO_ACCOUNT_SID ?? ""; },
  get twilioToken() { return process.env.TWILIO_AUTH_TOKEN ?? ""; },
  /** Número de Twilio (+1…) o Messaging Service SID (MG…). */
  get twilioRemitente() { return process.env.TWILIO_FROM ?? ""; },
  /** Places API (New) de Google: sugerencias de direcciones. Opcional. */
  get googleMapsKey() { return process.env.GOOGLE_MAPS_API_KEY ?? ""; },
  /** Con "1" se exige el código por SMS aunque Twilio no esté configurado (en local sale en la consola). */
  get smsObligatorio() { return process.env.SMS_OBLIGATORIO === "1"; },
  bucket: "privado",
};

export function esModoLocal() {
  return !config.supabaseUrl || !config.supabaseServiceKey;
}

/** Falla de forma explícita si falta configuración en un despliegue real. */
export function exigirConfiguracion() {
  const faltan: string[] = [];
  // En producción el modo local solo se permite de forma explícita (pruebas en este equipo).
  const enProduccion = process.env.NODE_ENV === "production" && process.env.MODO_LOCAL !== "1";
  const modoLocal = esModoLocal();
  if (enProduccion) {
    if (!config.supabaseUrl) faltan.push("SUPABASE_URL");
    if (!config.supabaseServiceKey) faltan.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (enProduccion || !modoLocal) {
    if (config.claveCifrado.length < 32) faltan.push("DATA_ENCRYPTION_KEY (mínimo 32 caracteres)");
    if (config.claveSesion.length < 32) faltan.push("SESSION_SECRET (mínimo 32 caracteres)");
  }
  if (faltan.length) throw new Error(`Falta configuración del servidor: ${faltan.join(", ")}`);
}

/** Claves de desarrollo, solo en modo local. */
export function claveCifrado(): Buffer {
  exigirConfiguracion();
  // Cualquier frase larga sirve: se deriva una clave de 32 bytes con SHA-256.
  if (config.claveCifrado) return createHash("sha256").update(`vip-directory:${config.claveCifrado}`).digest();
  return Buffer.alloc(32, 7);
}
export function claveSesion(): string {
  exigirConfiguracion();
  return config.claveSesion || "clave-de-sesion-solo-para-desarrollo-local";
}
/**
 * Contraseña de arranque: solo sirve para crear la primera cuenta (AdminDirectory)
 * mientras no exista ningún administrador. Luego deja de usarse.
 */
export function claveArranque(): string {
  exigirConfiguracion();
  if (config.claveAdmin) return config.claveAdmin.length >= 12 ? config.claveAdmin : "";
  return esModoLocal() ? "admin-local-123" : "";
}
