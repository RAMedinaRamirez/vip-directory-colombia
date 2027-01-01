import "server-only";
import { empresa } from "@/data/empresa";
import { db } from "./almacen";
import { config, esModoLocal } from "./config";
import { correoConfigurado, enviarCorreo } from "./mensajes";

/** Correos que reciben los avisos: los administradores activos que lo pidieron; si ninguno tiene correo, el de la empresa. */
export async function destinatariosAvisos(): Promise<string[]> {
  const admins = await db().buscar("administradores", { activo: true });
  const correos = [...new Set(admins.filter((a) => a.recibe_avisos && a.correo).map((a) => a.correo!.toLowerCase()))];
  return correos.length ? correos : [empresa.correo];
}

/**
 * Aviso a los administradores cuando llega una solicitud nueva o cambios por revisar.
 * No incluye datos de la persona: solo cuántos perfiles esperan y el enlace al panel.
 * Si falla, no interrumpe el registro.
 */
export async function avisarPendientes(motivo: "nuevo" | "cambios" | "tienda") {
  try {
    if (!correoConfigurado() && !esModoLocal()) return;
    if (motivo === "tienda") {
      const n = (await db().buscar("tiendas", { estado: "pendiente" })).length;
      const texto = `Se registró un sex shop.\n\nTiendas pendientes por aprobar: ${n}\n\nRevísalas en el panel de administrador: ${config.sitioUrl}/admin/tiendas\n\nRecuerda: ninguna tienda se publica hasta que la apruebes.`;
      for (const correo of await destinatariosAvisos()) await enviarCorreo(correo, `Hay sex shops pendientes por aprobar (${n})`, texto);
      return;
    }
    const registros = await db().buscar("registros");
    const pendientes = registros.filter((r) => r.estado === "pendiente").length;
    const cambios = registros.filter((r) => !!r.perfil_pendiente).length;
    const lineas = [
      motivo === "nuevo" ? "Llegó una nueva solicitud de registro." : "Una modelo envió cambios a su perfil.",
      "",
      `Perfiles pendientes por aprobar: ${pendientes}`,
      `Cambios de perfil por revisar: ${cambios}`,
      "",
      `Revísalos en el panel de administrador: ${config.sitioUrl}/admin`,
      "",
      "Recuerda: ningún perfil se publica hasta que confirmes edad, identidad y contenido.",
    ];
    const asunto = motivo === "nuevo" ? `Hay perfiles pendientes por aprobar (${pendientes})` : "Hay cambios de perfil por revisar";
    for (const correo of await destinatariosAvisos()) await enviarCorreo(correo, asunto, lineas.join("\n"));
  } catch (e) {
    console.error("Aviso a administradores", e);
  }
}
