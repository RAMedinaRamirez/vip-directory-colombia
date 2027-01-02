"use server";

import { revalidatePath } from "next/cache";
import { RUTA_CLUBES } from "@/data/clubes";
import { RUTA_TIENDAS } from "@/data/tiendas";
import type { FotoNegocio } from "@/data/negocios";
import { db, registrarBitacora } from "@/lib/servidor/almacen";
import { buscarNegocio, rutasDe } from "@/lib/servidor/negocios";
import { exigirAdmin } from "@/lib/servidor/sesion";

async function cambiar(form: FormData, accion: string, nuevas: (fotos: FotoNegocio[], foto: string) => FotoNegocio[]) {
  const admin = await exigirAdmin();
  const tabla = form.get("tabla") === "clubes" ? "clubes" : "tiendas";
  const n = await buscarNegocio(tabla, String(form.get("id")));
  if (!n) throw new Error("Negocio no encontrado");
  const antes = n.fotos ?? [];
  const fotos = nuevas(antes, String(form.get("foto") ?? ""));
  await db().actualizar(tabla, n.id, { fotos });
  const borradas = rutasDe({ logo_ruta: null, fotos: antes.filter((a) => !fotos.some((f) => f.id === a.id)) });
  if (borradas.length) await db().borrarObjetos(borradas);
  await registrarBitacora(null, accion, `${tabla} · ${n.slug} · por ${admin.usuario}`);
  revalidatePath(`/admin/${tabla}`);
  revalidatePath(tabla === "clubes" ? RUTA_CLUBES : RUTA_TIENDAS, "layout");
}

/** Aprueba una foto o, sin `foto`, todas las del negocio. */
export async function aprobarFotos(form: FormData) {
  await cambiar(form, "negocio_fotos_aprobadas", (fotos, id) => fotos.map((f) => (!id || f.id === id ? { ...f, aprobada: true } : f)));
}

export async function quitarFoto(form: FormData) {
  await cambiar(form, "negocio_foto_quitada", (fotos, id) => fotos.filter((f) => f.id !== id));
}
