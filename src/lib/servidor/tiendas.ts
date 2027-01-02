import "server-only";
import { consentimientosTienda, validarTienda, type TiendaPublica } from "@/data/tiendas";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type Tienda } from "./almacen";
import { avisarTienda } from "./avisosAdmin";
import { ErrorUsuario } from "./errores";
import { fotosPublicas, guardarConImagenes, leerDatos, leerImagenes, leerResponsable, revisarLimites } from "./negocios";

/** Registro de sex shops. Se publican al enviarse, sin aprobación (decisión del dueño), pero sus fotos esperan la del administrador; el administrador puede ocultarlas o eliminarlas. */
export async function crearTienda(form: FormData, ip: string, agente: string) {
  const c = leerDatos(form);
  const v = validarTienda(c);
  if ("error" in v) throw new ErrorUsuario(v.error);
  const { tienda: datos } = v;
  const responsable = leerResponsable(c, consentimientosTienda);
  const imagenes = await leerImagenes(form, datos.modalidad === "fisica");

  const todas = await db().buscar("tiendas", {}, { campo: "creado", desc: true });
  revisarLimites(todas, ip);
  const base = slugify(datos.nombre);
  // Una tienda que el administrador ocultó no vuelve a publicarse con solo registrarse otra vez.
  if (todas.some((t) => t.estado !== "aprobado" && t.datos.whatsapp === datos.whatsapp)) throw new ErrorUsuario("No pudimos publicar esta tienda. Escríbenos desde Ayuda.");
  if (todas.some((t) => t.datos.whatsapp === datos.whatsapp && slugify(t.datos.nombre) === base)) throw new ErrorUsuario("Esta tienda ya está publicada. Para cambiar sus datos, escríbenos desde Ayuda.");
  let slug = base;
  for (let i = 2; (await db().buscar("tiendas", { slug })).length; i++) slug = `${base}-${i}`;

  const id = nuevoId();
  const fecha = ahora();
  await guardarConImagenes("tiendas", id, imagenes, (l) =>
    db().insertar("tiendas", [{
      id, creado: fecha, estado: "aprobado", slug, datos, ...responsable, ...l,
      revisado_en: null, revisado_por: null, publicado_en: fecha, motivo: null, ip, user_agent: agente,
    }]),
  );
  await registrarBitacora(null, "tienda_publicada", `${slug} · sin revisión · IP ${ip}`);
  await avisarTienda(datos.nombre, imagenes.fotos.length);
  return { ok: true, slug };
}

const publica = (t: Tienda): TiendaPublica => ({ ...t.datos, slug: t.slug, logo: t.logo_ruta ? `/api/tiendas/logo/${t.id}` : undefined, ...fotosPublicas("tiendas", t) });

/** Tiendas publicadas: todas menos las que ocultó el administrador. */
export async function tiendasPublicas(): Promise<TiendaPublica[]> {
  return (await db().buscar("tiendas", { estado: "aprobado" }, { campo: "publicado_en", desc: true })).map(publica);
}

export async function tiendaPublica(slug: string): Promise<TiendaPublica | null> {
  const [t] = await db().buscar("tiendas", { slug, estado: "aprobado" });
  return t ? publica(t) : null;
}
