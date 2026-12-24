"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calcularEdad } from "@/data/consentimientos";
import { ahora, db, nuevoId, registrarBitacora, type DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { buscarAdministrador, cerrarSesion, exigirAdmin, iniciarSesion, MIN_CLAVE_ADMIN } from "@/lib/servidor/sesion";
import { claveValida, hashClave } from "@/lib/servidor/cuentas";
import { editarPerfilAdmin } from "@/lib/servidor/registros";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { config } from "@/lib/servidor/config";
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
  const r = await iniciarSesion(String(form.get("usuario") ?? ""), String(form.get("clave") ?? ""));
  if ("error" in r) return r.error;
  redirect(r.admin.debe_cambiar_clave ? "/admin/cuenta" : "/admin");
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

/** ¿Ya salió el correo de la última aprobación? Evita duplicarlo si la aprobación se repite tras un corte. */
async function correoDeAprobacionEnviado(id: string) {
  const [ultimo] = (await db().buscar("bitacora", { registro_id: id }, { campo: "creado", desc: true }))
    .filter((b) => b.accion === "aprobado" || b.accion === "correo_anuncio_enviado");
  return ultimo?.accion === "correo_anuncio_enviado";
}

/** Se puede repetir sin riesgo: si se cortó a la mitad, completa lo que faltó sin duplicar correo ni saldo. */
export async function aprobar(form: FormData) {
  const admin = await exigirAdmin();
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
  if (r.estado !== "aprobado") {
    await publicarPendientes(id);
    await db().actualizar("registros", id, { estado: "aprobado", edad_verificada: true, revisado_en: ahora(), publicado_en: r.publicado_en ?? ahora(), motivo: null });
    await registrarBitacora(id, "aprobado", `Edad comprobada en documento: ${edad} años · por ${admin.usuario}`);
  }
  try {
    await otorgarBeneficios(id);
  } catch (e) {
    console.error("Beneficios Fundadora/referido", e);
  }
  const [aprobado] = await db().buscar("registros", { id });
  if (!(await correoDeAprobacionEnviado(id))) try {
    // Registros sin cuenta (anteriores a las cuentas de modelo): se usa el correo que dieron al registrarse.
    const [c] = r.cuenta_id ? await db().buscar("cuentas", { id: r.cuenta_id }) : [];
    const { artistico, creditos, fundadora } = aprobado.perfil;
    const m = correoAprobacion({ nombre: artistico, slug: aprobado.slug, creditos: creditos ?? 0, fundadora: fundadora === true, origen: config.sitioUrl });
    await enviarCorreo(c?.correo ?? privado.correo, m.asunto, m.texto, m.html);
    await registrarBitacora(id, "correo_anuncio_enviado");
  } catch (e) {
    console.error("Aviso por correo", e);
    await registrarBitacora(id, "correo_anuncio_fallo", "No se pudo enviar a la modelo el correo con el enlace a su anuncio").catch(() => {});
  }
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

export async function rechazar(form: FormData) {
  const admin = await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  const motivo = String(form.get("motivo") ?? "").slice(0, 300) || "Sin motivo";
  await db().actualizar("registros", id, { estado: "rechazado", revisado_en: ahora(), motivo });
  await registrarBitacora(id, "rechazado", `${motivo} · por ${admin.usuario}`);
  await avisar(r, "Tu perfil necesita cambios", `Motivo: ${motivo}`);
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

export async function aprobarCambios(form: FormData) {
  const admin = await exigirAdmin();
  const id = String(form.get("id"));
  const r = await cargar(id);
  if (!r.perfil_pendiente) redirect(`/admin/registros/${id}`);
  if (form.get("confirmo_cambios") !== "si") redirect(`/admin/registros/${id}?error=confirmar_cambios`);
  await db().actualizar("registros", id, { perfil: conservarBeneficios(r.perfil, r.perfil_pendiente), perfil_pendiente: null, revisado_en: ahora() });
  await publicarPendientes(id);
  await registrarBitacora(id, "cambios_aprobados", `por ${admin.usuario}`);
  await avisar(r, "Tus cambios fueron publicados", `Revisamos y publicamos los cambios de tu perfil. Míralo aquí: ${config.sitioUrl}/modelos/${encodeURIComponent(r.slug)}`);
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
  const admin = await exigirAdmin();
  const id = String(form.get("id"));
  await cargar(id);
  await db().actualizar("registros", id, { estado: "retirado", motivo: String(form.get("motivo") ?? "Retirado por el administrador").slice(0, 300) });
  await registrarBitacora(id, "retirado", `por ${admin.usuario}`);
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

/** Borrado definitivo (derecho de supresión, Ley 1581). Conserva solo una línea en la bitácora. */
export async function eliminar(form: FormData) {
  const admin = await exigirAdmin();
  const id = String(form.get("id"));
  if (form.get("confirmar") !== "ELIMINAR") redirect(`/admin/registros/${id}?error=eliminar`);
  const r = await cargar(id);
  const archivos = await db().buscar("archivos", { registro_id: id });
  await db().borrarObjetos(archivos.map((a) => a.ruta));
  for (const a of archivos) await db().borrar("archivos", a.id);
  for (const c of await db().buscar("consentimientos", { registro_id: id })) await db().borrar("consentimientos", c.id);
  for (const x of await resenasDe(id)) await db().borrar("resenas", x.id);
  await db().borrar("registros", id);
  await registrarBitacora(null, "registro_eliminado", `slug ${r.slug} · por ${admin.usuario}`);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function atenderReporte(form: FormData) {
  await exigirAdmin();
  await db().actualizar("reportes", String(form.get("id")), { atendido: true });
  revalidatePath("/admin/reportes");
}

/* ───────────── Edición por el administrador ───────────── */

/** Guarda el perfil público editado por el admin. Devuelve un mensaje de error o null. */
export async function guardarPerfilAdmin(id: string, cuerpo: Record<string, unknown>): Promise<string | null> {
  const admin = await exigirAdmin();
  try {
    await editarPerfilAdmin(id, cuerpo, admin.usuario);
  } catch (e) {
    if (e instanceof ErrorUsuario) return e.message;
    console.error("Editar perfil (admin)", e);
    return "No se pudo guardar. Intenta de nuevo.";
  }
  revalidatePath("/", "layout");
  return null;
}

/** Quita una foto o video del perfil (moderación). Los documentos no se pueden quitar aquí. */
export async function quitarArchivo(form: FormData) {
  const admin = await exigirAdmin();
  const id = String(form.get("id"));
  const [a] = await db().buscar("archivos", { id: String(form.get("archivo")), registro_id: id });
  if (a && (a.clase === "foto" || a.clase === "video")) {
    await db().borrarObjetos([a.ruta]).catch(() => {});
    await db().borrar("archivos", a.id);
    await registrarBitacora(id, "archivo_quitado", `${a.clase} · por ${admin.usuario}`);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/registros/${id}`);
}

/* ───────────── Cuentas de administrador ───────────── */

type Estado = { error?: string; ok?: string } | null;
const USUARIO_VALIDO = /^[A-Za-z0-9._-]{3,40}$/;
const correoValido = (c: string) => !c || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);

export async function cambiarMiClave(_prev: Estado, form: FormData): Promise<Estado> {
  const admin = await exigirAdmin({ permitirCambioPendiente: true });
  const actual = String(form.get("actual") ?? "");
  const nueva = String(form.get("nueva") ?? "");
  if (!(await claveValida(actual, admin.clave_hash))) return { error: "La contraseña actual no es correcta." };
  if (nueva.length < MIN_CLAVE_ADMIN) return { error: `La contraseña nueva debe tener al menos ${MIN_CLAVE_ADMIN} caracteres.` };
  if (nueva !== String(form.get("repetir") ?? "")) return { error: "Las dos contraseñas nuevas no coinciden." };
  if (nueva === actual) return { error: "La contraseña nueva debe ser distinta de la actual." };
  await db().actualizar("administradores", admin.id, { clave_hash: await hashClave(nueva), debe_cambiar_clave: false });
  await registrarBitacora(null, "admin_clave_cambiada", admin.usuario);
  if (admin.debe_cambiar_clave) redirect("/admin/cuenta?listo=1");
  return { ok: "Contraseña actualizada." };
}

export async function guardarMisAvisos(_prev: Estado, form: FormData): Promise<Estado> {
  const admin = await exigirAdmin({ permitirCambioPendiente: true });
  const correo = String(form.get("correo") ?? "").trim().toLowerCase().slice(0, 120);
  if (!correoValido(correo)) return { error: "Revisa el correo." };
  await db().actualizar("administradores", admin.id, { correo: correo || null, recibe_avisos: form.get("avisos") === "si" });
  revalidatePath("/admin/cuenta");
  return { ok: "Preferencias de avisos guardadas." };
}

export async function crearAdministrador(_prev: Estado, form: FormData): Promise<Estado> {
  const admin = await exigirAdmin();
  const usuario = String(form.get("usuario") ?? "").trim();
  const clave = String(form.get("clave") ?? "");
  const correo = String(form.get("correo") ?? "").trim().toLowerCase().slice(0, 120);
  if (!USUARIO_VALIDO.test(usuario)) return { error: "El usuario debe tener de 3 a 40 letras, números, punto, guion o guion bajo." };
  if (await buscarAdministrador(usuario)) return { error: "Ya existe un administrador con ese usuario." };
  if (clave.length < MIN_CLAVE_ADMIN) return { error: `La contraseña debe tener al menos ${MIN_CLAVE_ADMIN} caracteres.` };
  if (!correoValido(correo)) return { error: "Revisa el correo." };
  await db().insertar("administradores", [{
    id: nuevoId(), creado: ahora(), usuario, clave_hash: await hashClave(clave), correo: correo || null,
    recibe_avisos: form.get("avisos") === "si", activo: true, debe_cambiar_clave: true, ultimo_ingreso: null,
  }]);
  await registrarBitacora(null, "admin_creado", `${usuario} · por ${admin.usuario}`);
  revalidatePath("/admin/administradores");
  return { ok: `Administrador ${usuario} creado. Al entrar por primera vez deberá cambiar la contraseña.` };
}

async function otroAdmin(form: FormData) {
  const admin = await exigirAdmin();
  const [otro] = await db().buscar("administradores", { id: String(form.get("id")) });
  if (!otro) throw new ErrorUsuario("Administrador no encontrado.");
  if (otro.id === admin.id) throw new ErrorUsuario("No puedes cambiar tu propia cuenta desde aquí.");
  return { admin, otro };
}

export async function activarAdministrador(form: FormData) {
  const { admin, otro } = await otroAdmin(form);
  const activo = form.get("activo") === "si";
  await db().actualizar("administradores", otro.id, { activo });
  await registrarBitacora(null, activo ? "admin_activado" : "admin_desactivado", `${otro.usuario} · por ${admin.usuario}`);
  revalidatePath("/admin/administradores");
}

export async function restablecerClaveAdministrador(_prev: Estado, form: FormData): Promise<Estado> {
  const { admin, otro } = await otroAdmin(form);
  const clave = String(form.get("clave") ?? "");
  if (clave.length < MIN_CLAVE_ADMIN) return { error: `La contraseña debe tener al menos ${MIN_CLAVE_ADMIN} caracteres.` };
  await db().actualizar("administradores", otro.id, { clave_hash: await hashClave(clave), debe_cambiar_clave: true });
  await registrarBitacora(null, "admin_clave_restablecida", `${otro.usuario} · por ${admin.usuario}`);
  return { ok: `Contraseña temporal puesta a ${otro.usuario}. Deberá cambiarla al entrar.` };
}

export async function eliminarAdministrador(form: FormData) {
  const { admin, otro } = await otroAdmin(form);
  await db().borrar("administradores", otro.id);
  await registrarBitacora(null, "admin_eliminado", `${otro.usuario} · por ${admin.usuario}`);
  revalidatePath("/admin/administradores");
  redirect("/admin/administradores");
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
