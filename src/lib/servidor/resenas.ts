import "server-only";
import { headers } from "next/headers";
import { empresa } from "@/data/empresa";
import { LIMITES_RESENA as L, type ResenaConPerfil, type ResenaPublica } from "@/data/resenas";
import { ahora, db, nuevoId, registrarBitacora, type EstadoResena, type Registro, type Resena } from "./almacen";
import { exigirCuenta } from "./cuentas";
import { ErrorUsuario } from "./errores";
import { enviarCorreo } from "./mensajes";
import { miRegistro } from "./registros";

const DIA_MS = 24 * 3600_000;
const MAX_POR_DIA = 5;

const publica = (r: Resena): ResenaPublica => ({ id: r.id, autor: r.autor, calificacion: r.calificacion, texto: r.texto, creado: r.creado });
const visible = (r?: Registro) => Boolean(r && r.estado === "aprobado" && r.edad_verificada);

/** Si las reseñas fallan (por ejemplo, la tabla aún no existe), el resto de la página debe seguir funcionando. */
async function sinTumbar<T>(fn: () => Promise<T>, vacio: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error("Reseñas", e);
    return vacio;
  }
}

/** Todas las reseñas de un perfil, en cualquier estado (para borrarlas con el perfil). */
export const resenasDe = (registroId: string) => sinTumbar(() => db().buscar("resenas", { registro_id: registroId }), [] as Resena[]);

/** Reseñas aprobadas de un perfil, o null si la modelo no recibe reseñas. */
export async function resenasDelPerfil(slug: string): Promise<ResenaPublica[] | null> {
  return sinTumbar(async () => {
    const [r] = await db().buscar("registros", { slug });
    if (!visible(r) || r.acepta_resenas === false) return null;
    return (await db().buscar("resenas", { registro_id: r.id, estado: "aprobada" }, { campo: "creado", desc: true })).map(publica);
  }, null);
}

/** Reseñas aprobadas de todos los perfiles publicados que las aceptan, de la más reciente a la más antigua. */
export async function resenasPublicas(): Promise<ResenaConPerfil[]> {
  return sinTumbar(async () => {
    const [resenas, registros] = await Promise.all([
      db().buscar("resenas", { estado: "aprobada" }, { campo: "creado", desc: true }),
      db().buscar("registros", { estado: "aprobado" }),
    ]);
    const porId = new Map(registros.filter((r) => visible(r) && r.acepta_resenas !== false).map((r) => [r.id, r]));
    return resenas.flatMap((x) => {
      const r = porId.get(x.registro_id);
      return r ? [{ ...publica(x), slug: r.slug, nombre: r.perfil.artistico, ciudad: r.perfil.ciudad }] : [];
    });
  }, []);
}

/** Un cliente envía una reseña. Queda pendiente hasta que el administrador la apruebe. */
export async function crearResena(c: Record<string, unknown>, ip: string) {
  // Campo trampa: las personas no lo ven, los robots lo llenan. Se responde igual, sin guardar.
  if (c.sitio) return { ok: true };

  const autor = String(c.autor ?? "").replace(/\s+/g, " ").trim();
  const texto = String(c.texto ?? "").trim();
  const calificacion = Number(c.calificacion);
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) throw new ErrorUsuario("Elige una calificación de 1 a 5 estrellas.");
  if (autor.length < L.autorMin || autor.length > L.autorMax) throw new ErrorUsuario(`Escribe un nombre o apodo de ${L.autorMin} a ${L.autorMax} letras.`);
  if (texto.length < L.textoMin || texto.length > L.textoMax) throw new ErrorUsuario(`La reseña debe tener entre ${L.textoMin} y ${L.textoMax} caracteres.`);
  if (/https?:|www\.|@|(?:\d[\s.-]*){7,}/i.test(`${autor} ${texto}`)) throw new ErrorUsuario("No incluyas enlaces, correos, usuarios ni teléfonos en la reseña.");
  if (c.acepto !== true) throw new ErrorUsuario("Confirma que eres mayor de edad y que tu reseña es real.");

  const [r] = await db().buscar("registros", { slug: String(c.slug ?? "").slice(0, 80) });
  if (!visible(r) || r.acepta_resenas === false) throw new ErrorUsuario("Este perfil no recibe reseñas.");

  const recientes = (await db().buscar("resenas", { ip })).filter((x) => Date.now() - Date.parse(x.creado) < DIA_MS);
  if (recientes.some((x) => x.registro_id === r.id)) throw new ErrorUsuario("Ya enviaste una reseña de este perfil hoy.");
  if (recientes.length >= MAX_POR_DIA) throw new ErrorUsuario("Enviaste demasiadas reseñas hoy. Intenta mañana.");

  await db().insertar("resenas", [{ id: nuevoId(), creado: ahora(), registro_id: r.id, autor, calificacion, texto, estado: "pendiente", revisado_en: null, ip }]);

  try {
    const h = await headers();
    const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "directoriovip.com"}`;
    await enviarCorreo(
      process.env.CORREO_AVISOS || empresa.correo,
      `Reseña por revisar de ${r.perfil.artistico}`,
      `Llegó una reseña de ${calificacion} de 5 para ${r.perfil.artistico}.\n\nNo se publica hasta que la apruebes en: ${origen}/admin/resenas`,
    );
  } catch (e) {
    console.error("Aviso de reseña", e);
  }
  return { ok: true };
}

export async function cambiarEstadoResena(id: string, estado: Exclude<EstadoResena, "pendiente">) {
  const [x] = await db().buscar("resenas", { id });
  if (!x || x.estado === estado) return;
  await db().actualizar("resenas", id, { estado, revisado_en: ahora() });
  await registrarBitacora(x.registro_id, `resena_${estado}`, `${x.calificacion}/5 de ${x.autor}`);
}

/** La modelo decide si su perfil muestra y recibe reseñas. */
export async function guardarPreferenciaResenas(acepta: unknown) {
  if (typeof acepta !== "boolean") throw new ErrorUsuario("Solicitud no válida.");
  const cuenta = await exigirCuenta();
  const r = await miRegistro(cuenta.id);
  if (!r) throw new ErrorUsuario("Aún no tienes un perfil registrado.");
  await db().actualizar("registros", r.id, { acepta_resenas: acepta });
  await registrarBitacora(r.id, acepta ? "resenas_activadas" : "resenas_desactivadas");
  return { acepta };
}
