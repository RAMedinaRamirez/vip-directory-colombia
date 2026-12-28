import "server-only";
import { headers } from "next/headers";
import { empresa } from "@/data/empresa";
import { AVISO_RECARGA, VERSION_TERMINOS } from "@/data/legal";
import { formatoCOP } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type Recarga } from "./almacen";
import { cifrar, huella } from "./cifrado";
import { exigirCuenta } from "./cuentas";
import { ErrorUsuario } from "./errores";
import { enviarCorreo } from "./mensajes";
import { miRegistro } from "./registros";
import { agenteCliente, ipCliente } from "./sesion";

export const RECARGA_MINIMA = 20_000;
export const RECARGA_MAXIMA = 2_000_000;
const MAX_PENDIENTES = 3;
const TIPOS = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Referencia fija de cada perfil para escribir en el mensaje de la transferencia. */
export const referenciaDe = (registroId: string) => `VIP-${huella(`recarga:${registroId}`).replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase()}`;

/** Parte del saldo que viene de recargas. El saldo de regalo se gasta primero (términos, 10.3), así que lo que queda es recargado hasta el total de recargas confirmadas. */
export async function saldoRecargado(registroId: string, saldo: number) {
  const total = (await misRecargas(registroId)).filter((x) => x.estado === "confirmada").reduce((s, x) => s + x.monto, 0);
  return Math.min(saldo, total);
}

/** Correo donde llegan los avisos de recargas pendientes. */
const correoAvisos = () => process.env.CORREO_AVISOS || empresa.correo;

async function origen() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "directoriovip.com"}`;
}

export async function misRecargas(registroId: string) {
  return db().buscar("recargas", { registro_id: registroId }, { campo: "creado", desc: true });
}

/** La modelo informa una transferencia y sube el comprobante. Queda pendiente hasta que el administrador la confirme. */
export async function solicitarRecarga(form: FormData) {
  const cuenta = await exigirCuenta();
  const r = await miRegistro(cuenta.id);
  if (!r || r.estado !== "aprobado") throw new ErrorUsuario("Tu perfil debe estar publicado para recargar tu cuenta.");

  const monto = Math.round(Number(form.get("monto")));
  if (!Number.isFinite(monto) || monto < RECARGA_MINIMA || monto > RECARGA_MAXIMA)
    throw new ErrorUsuario(`El valor debe estar entre ${formatoCOP(RECARGA_MINIMA)} y ${formatoCOP(RECARGA_MAXIMA)}.`);
  const banco = String(form.get("banco") ?? "").trim().slice(0, 60);
  if (!banco) throw new ErrorUsuario("Elige el banco o billetera desde donde enviaste.");
  const archivo = form.get("comprobante");
  if (!(archivo instanceof File) || !TIPOS.includes(archivo.type)) throw new ErrorUsuario("Adjunta el comprobante como imagen (JPG, PNG, WEBP) o PDF.");
  if (archivo.size > 5 * 1024 * 1024) throw new ErrorUsuario("El comprobante no puede superar 5 MB.");

  const pendientes = (await misRecargas(r.id)).filter((x) => x.estado === "pendiente");
  if (pendientes.length >= MAX_PENDIENTES) throw new ErrorUsuario("Ya tienes recargas en revisión. Espera a que las confirmemos.");

  // Prueba de aceptación: solo cuenta si la página mostró los términos vigentes.
  if (form.get("terminos") !== VERSION_TERMINOS) throw new ErrorUsuario("Actualizamos los términos. Vuelve a cargar la página, léelos y envía el comprobante otra vez.");

  const id = nuevoId();
  const ruta = `recargas/${r.id}/${id}.bin`;
  await db().subirObjeto(ruta, cifrar(Buffer.from(await archivo.arrayBuffer())), "application/octet-stream");
  const recarga: Recarga = {
    id, creado: ahora(), registro_id: r.id, monto, referencia: referenciaDe(r.id), banco,
    comprobante_ruta: ruta, comprobante_mime: archivo.type, estado: "pendiente", revisado_en: null, motivo: null,
  };
  // La aceptación se guarda antes que la recarga para que no exista una recarga sin su prueba.
  await db().insertar("consentimientos", [{
    id: nuevoId(), registro_id: r.id, clave: `recarga:${id}`, documento: `Términos y condiciones · recarga de ${formatoCOP(monto)}`, version: VERSION_TERMINOS,
    texto: `${AVISO_RECARGA} Al enviar el comprobante aceptas los Términos y condiciones (${VERSION_TERMINOS}).`,
    aceptado_cliente: String(form.get("aceptado") ?? "").slice(0, 60), registrado_en: ahora(), ip: await ipCliente(), user_agent: await agenteCliente(),
  }]);
  await db().insertar("recargas", [recarga]);
  await registrarBitacora(r.id, "recarga_solicitada", `${formatoCOP(monto)} desde ${banco}. Ref ${recarga.referencia}`);

  try {
    await enviarCorreo(
      correoAvisos(),
      `Recarga pendiente: ${formatoCOP(monto)} de ${r.perfil.artistico}`,
      [
        `${r.perfil.artistico} informa una recarga por Bre-B.`,
        ``,
        `Valor: ${formatoCOP(monto)}`,
        `Referencia en el mensaje: ${recarga.referencia}`,
        `Banco o billetera de origen: ${banco}`,
        ``,
        `Revisa en tu banco que el dinero llegó y confírmala en: ${await origen()}/admin/recargas`,
      ].join("\n"),
    );
  } catch (e) {
    console.error("Aviso de recarga", e);
  }
  return { ok: true, referencia: recarga.referencia };
}

async function avisarModelo(registroId: string, asunto: string, texto: string) {
  try {
    const [r] = await db().buscar("registros", { id: registroId });
    if (!r?.cuenta_id) return;
    const [c] = await db().buscar("cuentas", { id: r.cuenta_id });
    if (c) await enviarCorreo(c.correo, asunto, `${texto}\n\nIngresa a tu cuenta: ${await origen()}/mi-perfil`);
  } catch (e) {
    console.error("Aviso de recarga a la modelo", e);
  }
}

/** El administrador confirma que el dinero llegó: se suma al saldo del perfil. */
export async function confirmarRecarga(id: string) {
  const [rc] = await db().buscar("recargas", { id });
  if (!rc || rc.estado !== "pendiente") return;
  // Se marca primero para que un doble clic no sume dos veces.
  await db().actualizar("recargas", id, { estado: "confirmada", revisado_en: ahora() });
  const [r] = await db().buscar("registros", { id: rc.registro_id });
  if (!r) return;
  const creditos = (r.perfil.creditos ?? 0) + rc.monto;
  await db().actualizar("registros", r.id, { perfil: { ...r.perfil, creditos } });
  await registrarBitacora(r.id, "recarga_confirmada", `+${rc.monto}. Saldo ${creditos}. Ref ${rc.referencia}`);
  await avisarModelo(r.id, "Tu recarga fue confirmada", `Confirmamos tu recarga de ${formatoCOP(rc.monto)}. Tu saldo ahora es ${formatoCOP(creditos)}. Ya puedes usarlo para ser más visible.`);
}

export async function rechazarRecarga(id: string, motivo: string) {
  const [rc] = await db().buscar("recargas", { id });
  if (!rc || rc.estado !== "pendiente") return;
  const m = motivo.trim().slice(0, 300) || "No encontramos la transferencia en nuestra cuenta.";
  await db().actualizar("recargas", id, { estado: "rechazada", revisado_en: ahora(), motivo: m });
  await registrarBitacora(rc.registro_id, "recarga_rechazada", `${rc.monto}. ${m}`);
  await avisarModelo(rc.registro_id, "No pudimos confirmar tu recarga", `No pudimos confirmar tu recarga de ${formatoCOP(rc.monto)}. Motivo: ${m}\nSi crees que es un error, escríbenos desde Ayuda con el comprobante.`);
}
