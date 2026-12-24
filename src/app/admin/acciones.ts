"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { calcularEdad } from "@/data/consentimientos";
import { ahora, db, registrarBitacora, type DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { cerrarSesion, exigirAdmin, iniciarSesion } from "@/lib/servidor/sesion";
import { enviarCorreo } from "@/lib/servidor/mensajes";
import { conservarBeneficios, otorgarBeneficios } from "@/lib/servidor/fundadoras";
import { correoAprobacion } from "@/lib/servidor/correoAprobacion";
import { confirmarRecarga, rechazarRecarga } from "@/lib/servidor/recargas";
import { cambiarEstadoResena, resenasDe } from "@/lib/servidor/resenas";
import type { Registro } from "@/lib/servidor/almacen";
import { descartarPendientes, publicarPendientes } from "@/lib/servidor/fotosPerfil";

/** Aviso por correo a la modelo; si falla, no detiene la acción del administrador. */
async function avisar(r: Registro, asunto: string, texto: string) {
  try {
    if (!r.cuenta_id) return;
    const [c] = await db().buscar("cuentas", { id: r.cuenta_id });
    if (c) await enviarCorreo(c.correo, asunto, `${texto}\n\nIngresa a tu cuenta en VIP Directory Colombia para ver los detalles.`);
  } catch (e) {
    console.error("Aviso por correo", e);
  }
}

export async function ingresar(_prev: string | null, form: FormData): Promise<string | null> {
  const error = await iniciarSesion(String(form.get("clave") ?? ""));
  if (error) return error;
  redirect("/admin");
}

export async function salir() {
  await cerrarSesion();
  redirect("/admin/ingresar");
}

async function cargar(id: string) {
  const [r] = await db().buscar("registros", { id });
  if (!r) throw new Error("Registro no encontrado");
  return r;
}

export async function aprobar(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  if (form.get("confirmo_edad") !== "si" || form.get("confirmo_identidad") !== "si" || form.get("confirmo_contenido") !== "si") {
    redirect(`/admin/registros/${id}?error=confirmar`);
  }
  const privado: DatosPrivados = JSON.parse(descifrarTexto(r.privado_cifrado));
  const edad = calcularEdad(privado.nacimiento);
  if (edad === null || edad < 18) redirect(`/admin/registros/${id}?error=menor`);
  const archivos = await db().buscar("archivos", { registro_id: id });
  for (const c of ["documento_frente", "documento_reverso", "selfie"]) {
    if (!archivos.some((a) => a.clase === c && a.subido)) redirect(`/admin/registros/${id}?error=documentos`);
  }
  await publicarPendientes(id);
  await db().actualizar("registros", id, { estado: "aprobado", edad_verificada: true, revisado_en: ahora(), publicado_en: r.publicado_en ?? ahora(), motivo: null });
  await registrarBitacora(id, "aprobado", `Edad comprobada en documento: ${edad} años`);
  try {
    await otorgarBeneficios(id);
  } catch (e) {
    console.error("Beneficios Fundadora/referido", e);
  }
  const [aprobado] = await db().buscar("registros", { id });
  try {
    const [c] = r.cuenta_id ? await db().buscar("cuentas", { id: r.cuenta_id }) : [];
    if (c && aprobado) {
      const h = await headers();
      const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "directoriovip.com"}`;
      const m = correoAprobacion({ nombre: aprobado.perfil.artistico, creditos: aprobado.perfil.creditos ?? 0, fundadora: aprobado.perfil.fundadora === true, origen });
      await enviarCorreo(c.correo, m.asunto, m.texto, m.html);
    }
  } catch (e) {
    console.error("Aviso por correo", e);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

export async function rechazar(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  const motivo = String(form.get("motivo") ?? "").slice(0, 300) || "Sin motivo";
  await db().actualizar("registros", id, { estado: "rechazado", revisado_en: ahora(), motivo });
  await registrarBitacora(id, "rechazado", motivo);
  await avisar(r, "Tu perfil necesita cambios", `Motivo: ${motivo}`);
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

export async function aprobarCambios(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  if (!r.perfil_pendiente) redirect(`/admin/registros/${id}`);
  if (form.get("confirmo_cambios") !== "si") redirect(`/admin/registros/${id}?error=confirmar_cambios`);
  await db().actualizar("registros", id, { perfil: conservarBeneficios(r.perfil, r.perfil_pendiente), perfil_pendiente: null, revisado_en: ahora() });
  await publicarPendientes(id);
  await registrarBitacora(id, "cambios_aprobados");
  await avisar(r, "Tus cambios fueron publicados", "Revisamos y publicamos los cambios de tu perfil.");
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

export async function rechazarCambios(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  const motivo = String(form.get("motivo") ?? "").slice(0, 300) || "Sin motivo";
  await db().actualizar("registros", id, { perfil_pendiente: null, revisado_en: ahora() });
  await descartarPendientes(id);
  await registrarBitacora(id, "cambios_rechazados", motivo);
  await avisar(r, "Tus cambios no fueron aprobados", `Motivo: ${motivo}. Tu perfil sigue publicado con la versión anterior.`);
  revalidatePath("/admin");
  redirect(`/admin/registros/${id}`);
}

export async function retirar(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  await cargar(id);
  await db().actualizar("registros", id, { estado: "retirado", motivo: String(form.get("motivo") ?? "Retirado por el administrador").slice(0, 300) });
  await registrarBitacora(id, "retirado");
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

/** Borrado definitivo (derecho de supresión, Ley 1581). Conserva solo una línea en la bitácora. */
export async function eliminar(form: FormData) {
  await exigirAdmin();
  const id = String(form.get("id"));
  if (form.get("confirmar") !== "ELIMINAR") redirect(`/admin/registros/${id}?error=eliminar`);
  const r = await cargar(id);
  const archivos = await db().buscar("archivos", { registro_id: id });
  await db().borrarObjetos(archivos.map((a) => a.ruta));
  for (const a of archivos) await db().borrar("archivos", a.id);
  for (const c of await db().buscar("consentimientos", { registro_id: id })) await db().borrar("consentimientos", c.id);
  for (const x of await resenasDe(id)) await db().borrar("resenas", x.id);
  await db().borrar("registros", id);
  await registrarBitacora(null, "registro_eliminado", `slug ${r.slug}`);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function atenderReporte(form: FormData) {
  await exigirAdmin();
  await db().actualizar("reportes", String(form.get("id")), { atendido: true });
  revalidatePath("/admin/reportes");
}

export async function confirmarRecargaAdmin(form: FormData) {
  await exigirAdmin();
  await confirmarRecarga(String(form.get("id")));
  revalidatePath("/admin/recargas");
  revalidatePath("/", "layout");
}

export async function rechazarRecargaAdmin(form: FormData) {
  await exigirAdmin();
  await rechazarRecarga(String(form.get("id")), String(form.get("motivo") ?? ""));
  revalidatePath("/admin/recargas");
}

export async function aprobarResena(form: FormData) {
  await exigirAdmin();
  await cambiarEstadoResena(String(form.get("id")), "aprobada");
  revalidatePath("/", "layout");
}

export async function rechazarResena(form: FormData) {
  await exigirAdmin();
  await cambiarEstadoResena(String(form.get("id")), "rechazada");
  revalidatePath("/", "layout");
}
