"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { RUTA_TIENDAS } from "@/data/tiendas";
import { ahora, db, registrarBitacora, type ContactoTienda, type Tienda } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { config } from "@/lib/servidor/config";
import { enviarCorreo } from "@/lib/servidor/mensajes";
import { exigirAdmin } from "@/lib/servidor/sesion";

async function cargar(form: FormData): Promise<Tienda> {
  const [t] = await db().buscar("tiendas", { id: String(form.get("id")) });
  if (!t) throw new Error("Tienda no encontrada");
  return t;
}

function volver(estado: string, error?: string): never {
  revalidatePath("/admin/tiendas");
  revalidatePath(RUTA_TIENDAS);
  redirect(`/admin/tiendas?estado=${estado}${error ? `&error=${error}` : ""}`);
}

/** Si quien registró dejó correo, se le avisa. Si falla, no detiene la acción. */
async function avisar(t: Tienda, asunto: string, texto: string) {
  try {
    const { correo } = JSON.parse(descifrarTexto(t.contacto_cifrado)) as ContactoTienda;
    if (correo) await enviarCorreo(correo, asunto, texto);
  } catch (e) {
    console.error("Aviso a la tienda", e);
  }
}

const motivoDe = (form: FormData) => String(form.get("motivo") ?? "").trim().slice(0, 300) || "Sin motivo";

export async function aprobarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  if (form.get("confirmo_tienda") !== "si" || form.get("confirmo_contenido") !== "si") volver(t.estado, "confirmar");
  if (t.estado !== "aprobado") {
    await db().actualizar("tiendas", t.id, { estado: "aprobado", revisado_en: ahora(), revisado_por: admin.usuario, publicado_en: t.publicado_en ?? ahora(), motivo: null });
    await registrarBitacora(null, "tienda_aprobada", `${t.slug} · por ${admin.usuario}`);
    await avisar(t, "Tu tienda ya está publicada", `${t.datos.nombre} ya aparece en la página de sex shops: ${config.sitioUrl}${RUTA_TIENDAS}`);
  }
  volver("aprobado");
}

export async function rechazarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  const motivo = motivoDe(form);
  await db().actualizar("tiendas", t.id, { estado: "rechazado", revisado_en: ahora(), revisado_por: admin.usuario, motivo });
  await registrarBitacora(null, "tienda_rechazada", `${t.slug} · ${motivo} · por ${admin.usuario}`);
  await avisar(t, "No pudimos publicar tu tienda", `Motivo: ${motivo}. Puedes volver a registrarla con los datos corregidos.`);
  volver("rechazado");
}

export async function retirarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  const motivo = motivoDe(form);
  await db().actualizar("tiendas", t.id, { estado: "retirado", motivo });
  await registrarBitacora(null, "tienda_retirada", `${t.slug} · ${motivo} · por ${admin.usuario}`);
  volver("retirado");
}

export async function quitarLogo(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  if (t.logo_ruta) {
    await db().actualizar("tiendas", t.id, { logo_ruta: null, logo_mime: null });
    await db().borrarObjetos([t.logo_ruta]);
    await registrarBitacora(null, "tienda_logo_quitado", `${t.slug} · por ${admin.usuario}`);
  }
  volver(t.estado);
}

export async function eliminarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  if (form.get("confirmar") !== "ELIMINAR") volver(t.estado, "eliminar");
  if (t.logo_ruta) await db().borrarObjetos([t.logo_ruta]);
  await db().borrar("tiendas", t.id);
  await registrarBitacora(null, "tienda_eliminada", `${t.slug} · por ${admin.usuario}`);
  volver(t.estado);
}
