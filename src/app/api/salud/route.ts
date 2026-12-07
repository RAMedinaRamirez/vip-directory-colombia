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
  if (config.claveAdmin.length < 12) faltan.push("ADMIN_PASSWORD (mín. 12)");
  let baseDeDatos = "sin probar";
  let almacenamiento = "sin probar";
  if (!faltan.length) {
    try {
      await db().buscar("registros", { estado: "aprobado" });
      baseDeDatos = "ok";
    } catch (e) {
      baseDeDatos = e instanceof Error ? e.message.slice(0, 200) : "error";
    }
    try {
      await db().urlLectura("salud/prueba.txt", 10);
      almacenamiento = "ok";
    } catch (e) {
      almacenamiento = e instanceof Error ? e.message.slice(0, 200) : "error";
    }
  }
  return Response.json({ modoLocal: esModoLocal(), faltan, baseDeDatos, almacenamiento }, { headers: { "Cache-Control": "no-store" } });
}
