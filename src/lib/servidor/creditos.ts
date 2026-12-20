import "server-only";
import { productos, type IdProducto } from "@/data/creditos";
import { db, registrarBitacora, type DatosPublicos } from "./almacen";
import { exigirCuenta } from "./cuentas";
import { ErrorUsuario } from "./errores";
import { extender } from "./fundadoras";
import { miRegistro } from "./registros";

/** Fecha hasta la que está vigente un beneficio, o cadena vacía. */
export function vigente(fecha: string | undefined) {
  return fecha && Date.parse(fecha) > Date.now() ? fecha : "";
}

/** Paga publicidad (estado, Premium o VIP) con los créditos del perfil de la cuenta que inició sesión. */
export async function canjearCreditos(cuerpo: Record<string, unknown>) {
  const cuenta = await exigirCuenta();
  const producto = productos.find((p) => p.id === (cuerpo.producto as IdProducto));
  if (!producto) throw new ErrorUsuario("Elige una opción válida.");
  const r = await miRegistro(cuenta.id);
  if (!r || r.estado !== "aprobado") throw new ErrorUsuario("Tu perfil debe estar publicado para usar créditos.");

  // Se vuelve a leer justo antes de descontar para usar el saldo más reciente.
  const [actual] = await db().buscar("registros", { id: r.id });
  const perfil: DatosPublicos = actual.perfil;
  const saldo = perfil.creditos ?? 0;
  if (saldo < producto.precio) throw new ErrorUsuario("No tienes créditos suficientes para esta opción.");

  const campo = producto.tipo === "estado" ? "estadoHasta" : producto.tipo === "vip" ? "vipHasta" : "premiumHasta";
  const hasta = extender(perfil[campo], producto.dias);
  const creditos = saldo - producto.precio;
  await db().actualizar("registros", r.id, { perfil: { ...perfil, [campo]: hasta, creditos } });
  await registrarBitacora(r.id, "creditos_canje", `${producto.nombre}: -${producto.precio}. Saldo ${creditos}. Hasta ${hasta.slice(0, 16)}`);
  return { ok: true, creditos, hasta, campo };
}
