import { correoConfigurado, smsConfigurado, smsExigido } from "@/lib/servidor/mensajes";
import { connection } from "next/server";
import { config, esModoLocal } from "@/lib/servidor/config";
import { db } from "@/lib/servidor/almacen";

/** Diagnóstico sin datos sensibles: qué configuración falta y si la base de datos responde. */
export async function GET() {
  await connection();
  const faltan: string[] = [];
  if (!config.supabaseUrl) faltan.push("SUPABASE_URL");
  if (!config.supabaseServiceKey) faltan.push("SUPABASE_SERVICE_ROLE_KEY");
  if (config.claveCifrado.length < 32) faltan.push("DATA_ENCRYPTION_KEY (mín. 32)");
  if (config.claveSesion.length < 32) faltan.push("SESSION_SECRET (mín. 32)");
  let baseDeDatos = "sin probar";
  let administradores = "sin probar";
  let almacenamiento = "sin probar";
  if (!faltan.length) {
    try {
      await db().buscar("registros", { estado: "aprobado" });
      await db().buscar("cuentas", { correo: "salud@prueba" });
      baseDeDatos = "ok";
    } catch (e) {
      baseDeDatos = e instanceof Error ? e.message.slice(0, 200) : "error";
    }
    try {
      const n = (await db().buscar("administradores", { activo: true })).length;
      administradores = n ? `${n} activo(s)` : "ninguno todavía: el primer ingreso crea AdminDirectory";
    } catch {
      administradores = "falta la tabla: vuelve a ejecutar supabase/esquema.sql";
    }
    try {
      await db().urlLectura("salud/prueba.txt", 10);
      almacenamiento = "ok";
    } catch (e) {
      almacenamiento = e instanceof Error ? e.message.slice(0, 200) : "error";
    }
  }
  const correo = correoConfigurado() ? "configurado" : "falta RESEND_API_KEY / CORREO_REMITENTE";
  const sms = smsConfigurado() ? "configurado" : smsExigido() ? "exigido sin Twilio (SMS_OBLIGATORIO=1)" : "desactivado: se activa solo al poner TWILIO_*";
  const google = config.googleId && config.googleSecreto ? "configurado" : "desactivado: se activa al poner GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET";
  return Response.json({ modoLocal: esModoLocal(), faltan, baseDeDatos, administradores, almacenamiento, correo, sms, google }, { headers: { "Cache-Control": "no-store" } });
}
