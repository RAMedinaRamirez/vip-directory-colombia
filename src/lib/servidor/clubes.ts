import "server-only";
import { consentimientosClub, validarClub, type ClubPublico } from "@/data/clubes";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type Club } from "./almacen";
import { avisarClub } from "./avisosAdmin";
import { ErrorUsuario } from "./errores";
import { fotosPublicas, guardarConImagenes, leerDatos, leerImagenes, leerResponsable, revisarLimites } from "./negocios";

export async function slugLibre(nombre: string): Promise<string> {
  const base = slugify(nombre);
  let slug = base;
  for (let i = 2; (await db().buscar("clubes", { slug })).length; i++) slug = `${base}-${i}`;
  return slug;
}

/**
 * Registro público de un club o reservado. A diferencia de los sex shops, no se publica solo: la descripción es texto libre
 * y en este tipo de lugar podría anunciar a personas sin verificar, así que el administrador la lee antes.
 */
export async function crearClub(form: FormData, ip: string, agente: string) {
  const c = leerDatos(form);
  const v = validarClub(c);
  if ("error" in v) throw new ErrorUsuario(v.error);
  const { club: datos } = v;
  const responsable = leerResponsable(c, consentimientosClub);
  const imagenes = await leerImagenes(form, true);

  const todos = await db().buscar("clubes", {}, { campo: "creado", desc: true });
  revisarLimites(todos, ip);
  const clave = (d: { nombre: string; ciudad: string }) => `${slugify(d.nombre)}|${d.ciudad}`;
  if (todos.some((t) => clave(t.datos) === clave(datos))) throw new ErrorUsuario("Este lugar ya está registrado. Para cambiar sus datos, escríbenos desde Ayuda.");

  const id = nuevoId();
  const slug = await slugLibre(datos.nombre);
  await guardarConImagenes("clubes", id, imagenes, (l) =>
    db().insertar("clubes", [{ id, creado: ahora(), estado: "pendiente", slug, datos, creado_por: "formulario", ...responsable, ...l, ip, user_agent: agente }]),
  );
  await registrarBitacora(null, "club_registrado", `${slug} · pendiente · IP ${ip}`);
  await avisarClub(datos.nombre);
  return { ok: true, slug };
}

export const logoClub = (c: Club) => (c.logo_ruta ? `/api/clubes/logo/${c.id}` : undefined);
const publico = (c: Club): ClubPublico => ({ ...c.datos, slug: c.slug, logo: logoClub(c), ...fotosPublicas("clubes", c) });

export async function clubesPublicos(): Promise<ClubPublico[]> {
  return (await db().buscar("clubes", { estado: "publicado" }, { campo: "creado", desc: true })).map(publico);
}

export async function clubPublico(slug: string): Promise<ClubPublico | null> {
  const [c] = await db().buscar("clubes", { slug, estado: "publicado" });
  return c ? publico(c) : null;
}
