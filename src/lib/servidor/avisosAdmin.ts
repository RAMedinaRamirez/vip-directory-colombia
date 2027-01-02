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
export async function avisarPendientes(motivo: "nuevo" | "cambios") {
  try {
    if (!correoConfigurado() && !esModoLocal()) return;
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

/** Aviso de un club o reservado por revisar. Si falla, no interrumpe el registro. */
export async function avisarClub(nombre: string) {
  try {
    if (!correoConfigurado() && !esModoLocal()) return;
    const texto = `Se registró un club o reservado: ${nombre}\n\nTodavía no se ve en la página. Revísalo y publícalo aquí: ${config.sitioUrl}/admin/clubes?estado=pendiente\n\nAntes de publicarlo comprueba que sea un lugar real y que no anuncie a personas.`;
    for (const correo of await destinatariosAvisos()) await enviarCorreo(correo, "Club o reservado por revisar", texto);
  } catch (e) {
    console.error("Aviso a administradores", e);
  }
}

/** Aviso de una tienda nueva, que ya quedó publicada. Si falla, no interrumpe el registro. */
export async function avisarTienda(nombre: string, fotos: number) {
  try {
    if (!correoConfigurado() && !esModoLocal()) return;
    const texto = `Se registró y publicó un sex shop: ${nombre}\n\nMíralo aquí: ${config.sitioUrl}/sex-shops\n\n${fotos ? `Trae fotos por aprobar: ${fotos}. No se ven hasta que las apruebes en ${config.sitioUrl}/admin/tiendas\n\n` : ""}Si no es una tienda real o su logo es la foto de una persona, ocúltala o elimínala en el panel: ${config.sitioUrl}/admin/tiendas`;
    for (const correo of await destinatariosAvisos()) await enviarCorreo(correo, "Nuevo sex shop publicado", texto);
  } catch (e) {
    console.error("Aviso a administradores", e);
  }
}
