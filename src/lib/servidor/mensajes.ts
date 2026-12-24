import "server-only";
import { config, esModoLocal } from "./config";
import { ErrorUsuario } from "./errores";

export const correoConfigurado = () => !!config.resendKey && !!config.correoRemitente;
export const smsConfigurado = () => !!config.twilioSid && !!config.twilioToken && !!config.twilioRemitente;
/** El código por SMS solo se pide cuando Twilio está configurado (o con SMS_OBLIGATORIO=1, p. ej. para probar en local). */
export const smsExigido = () => smsConfigurado() || config.smsObligatorio;

/** `html` es opcional: si se da, se envía junto al texto plano (que sirve de respaldo). */
export async function enviarCorreo(destino: string, asunto: string, texto: string, html?: string) {
  if (!correoConfigurado()) {
    if (esModoLocal()) return console.log(`[correo a ${destino}] ${asunto}: ${texto}`);
    throw new ErrorUsuario("El envío de correos aún no está configurado. Intenta más tarde.");
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: config.correoRemitente, to: [destino], subject: asunto, text: texto, ...(html ? { html } : {}) }),
  });
  if (!r.ok) {
    console.error("Resend", r.status, await r.text().catch(() => ""));
    throw new ErrorUsuario("No pudimos enviar el correo. Revisa la dirección e intenta de nuevo.");
  }
}

export async function enviarSms(telefono: string, texto: string) {
  if (!smsConfigurado()) {
    if (esModoLocal()) return console.log(`[SMS a ${telefono}] ${texto}`);
    throw new ErrorUsuario("El envío de SMS aún no está configurado. Intenta más tarde.");
  }
  const cuerpo = new URLSearchParams({ To: telefono, Body: texto });
  cuerpo.set(config.twilioRemitente.startsWith("MG") ? "MessagingServiceSid" : "From", config.twilioRemitente);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.twilioSid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${config.twilioSid}:${config.twilioToken}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: cuerpo,
  });
  if (!r.ok) {
    console.error("Twilio", r.status, await r.text().catch(() => ""));
    throw new ErrorUsuario("No pudimos enviar el SMS. Revisa el número e intenta de nuevo.");
  }
}
