"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { RUTA_TIENDAS } from "@/data/tiendas";
import { ahora, db, registrarBitacora, type Tienda } from "@/lib/servidor/almacen";
import { rutasDe } from "@/lib/servidor/negocios";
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

const motivoDe = (form: FormData) => String(form.get("motivo") ?? "").trim().slice(0, 300) || "Sin motivo";

/** Vuelve a mostrar una tienda oculta. */
export async function mostrarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  await db().actualizar("tiendas", t.id, { estado: "aprobado", revisado_en: ahora(), revisado_por: admin.usuario, publicado_en: t.publicado_en ?? ahora(), motivo: null });
  await registrarBitacora(null, "tienda_mostrada", `${t.slug} · por ${admin.usuario}`);
  volver("aprobado");
}

export async function ocultarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  const motivo = motivoDe(form);
  await db().actualizar("tiendas", t.id, { estado: "retirado", revisado_en: ahora(), revisado_por: admin.usuario, motivo });
  await registrarBitacora(null, "tienda_oculta", `${t.slug} · ${motivo} · por ${admin.usuario}`);
  volver("retirado");
}

export async function quitarLogo(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  if (t.logo_ruta) {
    await db().actualizar("tiendas", t.id, { logo_ruta: null, logo_mime: null });
    const rutas = rutasDe({ logo_ruta: t.logo_ruta });
    if (rutas.length) await db().borrarObjetos(rutas);
    await registrarBitacora(null, "tienda_logo_quitado", `${t.slug} · por ${admin.usuario}`);
  }
  volver(t.estado);
}

export async function eliminarTienda(form: FormData) {
  const admin = await exigirAdmin();
  const t = await cargar(form);
  if (form.get("confirmar") !== "ELIMINAR") volver(t.estado, "eliminar");
  const rutas = rutasDe(t);
  if (rutas.length) await db().borrarObjetos(rutas);
  await db().borrar("tiendas", t.id);
  await registrarBitacora(null, "tienda_eliminada", `${t.slug} · por ${admin.usuario}`);
  volver(t.estado);
}
