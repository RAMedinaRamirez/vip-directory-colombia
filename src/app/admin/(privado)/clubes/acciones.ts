"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { RUTA_CLUBES, validarClub } from "@/data/clubes";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type Club } from "@/lib/servidor/almacen";
import { exigirAdmin } from "@/lib/servidor/sesion";

async function cargar(form: FormData): Promise<Club> {
  const [c] = await db().buscar("clubes", { id: String(form.get("id")) });
  if (!c) throw new Error("Lugar no encontrado");
  return c;
}

function volver(estado: string, error?: string): never {
  revalidatePath("/admin/clubes");
  revalidatePath(RUTA_CLUBES, "layout");
  redirect(`/admin/clubes?estado=${estado}${error ? `&error=${error}` : ""}`);
}

/** Crea un lugar o, si viene `id`, guarda sus cambios. Devuelve el error para no perder lo escrito. */
export async function guardarClub(_previo: string, form: FormData): Promise<string> {
  const admin = await exigirAdmin();
  const v = validarClub(Object.fromEntries(form));
  if ("error" in v) return v.error;
  if (form.get("id")) {
    const c = await cargar(form);
    await db().actualizar("clubes", c.id, { datos: v.club });
    await registrarBitacora(null, "club_editado", `${c.slug} · por ${admin.usuario}`);
    return volver(c.estado);
  }
  const base = slugify(v.club.nombre);
  let slug = base;
  for (let i = 2; (await db().buscar("clubes", { slug })).length; i++) slug = `${base}-${i}`;
  await db().insertar("clubes", [{ id: nuevoId(), creado: ahora(), estado: "publicado", slug, datos: v.club, creado_por: admin.usuario }]);
  await registrarBitacora(null, "club_creado", `${slug} · por ${admin.usuario}`);
  return volver("publicado");
}

export async function cambiarEstadoClub(form: FormData) {
  const admin = await exigirAdmin();
  const c = await cargar(form);
  const estado = form.get("estado") === "oculto" ? "oculto" : "publicado";
  await db().actualizar("clubes", c.id, { estado });
  await registrarBitacora(null, `club_${estado}`, `${c.slug} · por ${admin.usuario}`);
  volver(estado);
}

export async function eliminarClub(form: FormData) {
  const admin = await exigirAdmin();
  const c = await cargar(form);
  if (form.get("confirmar") !== "ELIMINAR") volver(c.estado, "eliminar");
  await db().borrar("clubes", c.id);
  await registrarBitacora(null, "club_eliminado", `${c.slug} · por ${admin.usuario}`);
  volver(c.estado);
}
