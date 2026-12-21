import "server-only";
import { CREDITOS_REFERIDO, CUPOS_FUNDADORAS, estadoPromocion } from "@/data/fundadoras";
import { db, registrarBitacora, type DatosPrivados, type DatosPublicos } from "./almacen";
import { descifrarTexto } from "./cifrado";

/** Suma días a partir de la fecha más lejana entre hoy y `desde` (el Premium se acumula). */
export function extender(desde: string | undefined, dias: number) {
  const base = Math.max(Date.now(), desde ? Date.parse(desde) || 0 : 0);
  return new Date(base + dias * 24 * 3600_000).toISOString();
}

/** Campos que asigna el servidor y que una edición del perfil nunca debe borrar. */
export function conservarBeneficios(anterior: DatosPublicos, nuevo: DatosPublicos): DatosPublicos {
  const copia = { ...nuevo };
  delete copia.fundadora;
  delete copia.premiumHasta;
  delete copia.vipHasta;
  delete copia.estadoHasta;
  delete copia.portadaHasta;
  delete copia.creditos;
  return {
    ...copia,
    ...(anterior.fundadora ? { fundadora: true } : {}),
    ...(anterior.premiumHasta ? { premiumHasta: anterior.premiumHasta } : {}),
    ...(anterior.vipHasta ? { vipHasta: anterior.vipHasta } : {}),
    ...(anterior.estadoHasta ? { estadoHasta: anterior.estadoHasta } : {}),
    ...(anterior.portadaHasta ? { portadaHasta: anterior.portadaHasta } : {}),
    ...(typeof anterior.creditos === "number" ? { creditos: anterior.creditos } : {}),
  };
}

export async function contarFundadoras() {
  return (await db().buscar("registros")).filter((r) => r.perfil?.fundadora).length;
}

export async function cuposFundadoras() {
  return Math.max(0, CUPOS_FUNDADORAS - (await contarFundadoras()));
}

/** Tramo vigente de la promoción (cupos y créditos que recibe la próxima Fundadora). */
export async function promocionActual() {
  return estadoPromocion(await contarFundadoras());
}

/**
 * Se llama al aprobar un perfil: le da el distintivo Fundadora y los créditos de bienvenida si quedan cupos y,
 * si llegó con un enlace de referido, suma créditos a quien la refirió. Cada beneficio se da una sola vez.
 */
export async function otorgarBeneficios(id: string) {
  const [r] = await db().buscar("registros", { id });
  if (!r || r.estado !== "aprobado") return;
  const hechos = await db().buscar("bitacora", { registro_id: id });

  const promo = await promocionActual();
  if (!r.perfil.fundadora && !hechos.some((b) => b.accion === "fundadora") && promo.creditos > 0) {
    const creditos = (r.perfil.creditos ?? 0) + promo.creditos;
    await db().actualizar("registros", id, { perfil: { ...r.perfil, fundadora: true, creditos } });
    await registrarBitacora(id, "fundadora", `Fundadora n.º ${promo.usados + 1}. Créditos de bienvenida: +${promo.creditos}. Saldo ${creditos}`);
  }

  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  if (!privado.referidoPor || hechos.some((b) => b.accion === "referido_premiado")) return;
  const [ref] = await db().buscar("registros", { slug: privado.referidoPor, estado: "aprobado" });
  if (!ref || ref.id === r.id || (ref.cuenta_id && ref.cuenta_id === r.cuenta_id)) return;
  const creditos = (ref.perfil.creditos ?? 0) + CREDITOS_REFERIDO;
  await db().actualizar("registros", ref.id, { perfil: { ...ref.perfil, creditos } });
  await registrarBitacora(ref.id, "premio_referido", `Referida: ${r.slug}. Créditos +${CREDITOS_REFERIDO}. Saldo ${creditos}`);
  await registrarBitacora(id, "referido_premiado", `Premio para ${ref.slug}`);
}

/** Referidas que ya fueron aprobadas y le dieron créditos a este perfil. */
export async function referidasPremiadas(id: string) {
  return (await db().buscar("bitacora", { registro_id: id })).filter((b) => b.accion === "premio_referido").length;
}

/** Valida el slug del enlace de referido. Si no sirve, se ignora sin bloquear el registro. */
export async function referenteValido(slug: unknown, cuentaId: string) {
  if (typeof slug !== "string" || slug.length > 80) return "";
  const [ref] = await db().buscar("registros", { slug, estado: "aprobado" });
  return ref && ref.cuenta_id !== cuentaId ? ref.slug : "";
}

/** Fecha de fin del Premium gratis si sigue vigente; si no, cadena vacía. */
export function premiumVigente(perfil: DatosPublicos) {
  return perfil.premiumHasta && Date.parse(perfil.premiumHasta) > Date.now() ? perfil.premiumHasta : "";
}
