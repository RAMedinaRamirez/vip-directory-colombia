import "server-only";
import { randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { VERSION_PRIVACIDAD } from "@/data/legal";
import { LIMITES_RESENA as L, tieneContacto } from "@/data/resenas";
import { ahora, db, nuevoId, type Cliente } from "./almacen";
import { cifrarTexto, firmaValida, firmar, huella } from "./cifrado";
import { normalizarCorreo } from "./cuentas";
import { ErrorUsuario } from "./errores";
import { enviarCorreo } from "./mensajes";

/* Clientes que se registran con alias y correo confirmado (con un código o con Google) para escribir reseñas. No tienen contraseña ni acceso a nada más. */

const COOKIE = "vip_cliente";
const DURACION_MS = 90 * 24 * 3600_000;
const VIGENCIA_MS = 10 * 60_000;
const ESPERA_MS = 45_000;
const MAX_INTENTOS = 5;
const MAX_CODIGOS_CORREO = 5;
const MAX_CODIGOS_IP = 10;
/** Tope de todo el sitio: el servicio de correo tiene un cupo diario que también usan las modelos. */
const MAX_CODIGOS_DIA = 60;

export async function clienteActual(): Promise<Cliente | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [id, exp, firma] = v.split(".");
  if (!id || !exp || !firma || Number(exp) < Date.now() || !firmaValida(`cliente:${id}:${exp}`, firma)) return null;
  const [c] = await db().buscar("clientes", { id });
  return c ?? null;
}

/** Alias para mostrar en el perfil. Si algo falla, el perfil se muestra como a un visitante sin registro. */
export async function aliasCliente(): Promise<string | null> {
  try {
    return (await clienteActual())?.alias ?? null;
  } catch (e) {
    console.error("Cliente", e);
    return null;
  }
}

/** Alias y aceptación: lo que se exige siempre, sin importar cómo se confirmó el correo. */
export function aliasAceptado(c: Record<string, unknown>): string {
  const alias = String(c.alias ?? "").replace(/\s+/g, " ").trim();
  if (alias.length < L.aliasMin || alias.length > L.aliasMax) throw new ErrorUsuario(`Escribe un alias de ${L.aliasMin} a ${L.aliasMax} letras.`);
  if (tieneContacto(alias)) throw new ErrorUsuario("El alias se publica: no uses tu correo, un enlace ni un teléfono.");
  if (c.acepto !== true) throw new ErrorUsuario("Confirma que eres mayor de edad y acepta la Política de privacidad.");
  return alias;
}

function datosRegistro(c: Record<string, unknown>) {
  const correo = normalizarCorreo(c.correo);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) throw new ErrorUsuario("Revisa tu correo.");
  const alias = aliasAceptado(c);
  return { alias, correo, correo_huella: huella(correo) };
}

/** Paso 1: envía un código al correo. Todavía no se crea el cliente ni se abre sesión. */
export async function pedirCodigoCliente(c: Record<string, unknown>, ip: string) {
  // Campo trampa: las personas no lo ven, los robots lo llenan. Se responde igual, sin enviar nada.
  if (c.sitio) return { enviado: true };
  const { correo, correo_huella } = datosRegistro(c);

  const dia = ahora().slice(0, 10);
  const hoy = await db().buscar("codigos_clientes", { dia });
  const suyos = hoy.filter((x) => x.correo_huella === correo_huella);
  if (suyos.some((x) => !x.usado && Date.now() - Date.parse(x.creado) < ESPERA_MS)) throw new ErrorUsuario("Espera un minuto antes de pedir otro código.");
  if (suyos.length >= MAX_CODIGOS_CORREO || hoy.filter((x) => x.ip === ip).length >= MAX_CODIGOS_IP) throw new ErrorUsuario("Pediste demasiados códigos hoy. Intenta mañana.");
  if (hoy.length >= MAX_CODIGOS_DIA) {
    console.error("Tope diario de códigos para clientes alcanzado");
    throw new ErrorUsuario("Hoy no podemos enviar más códigos. Intenta mañana.");
  }

  for (const x of await db().buscar("codigos_clientes", { correo_huella, usado: false })) await db().actualizar("codigos_clientes", x.id, { usado: true });
  const id = nuevoId();
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db().insertar("codigos_clientes", [{ id, creado: ahora(), dia, correo_huella, codigo_hash: firmar(`codigo-cliente:${id}:${codigo}`), expira: new Date(Date.now() + VIGENCIA_MS).toISOString(), intentos: 0, usado: false, ip }]);
  try {
    await enviarCorreo(correo, `Tu código: ${codigo}`, `Tu código para escribir una reseña en VIP Directory Colombia es ${codigo}. Vence en 10 minutos. Si no lo pediste, ignora este correo.`);
  } catch (e) {
    // El envío falló: se anula para que pueda pedir otro sin esperar.
    await db().actualizar("codigos_clientes", id, { usado: true });
    throw e;
  }
  return { enviado: true };
}

/** Paso 2: con el código correcto se crea el cliente (o se reconoce al que ya existía) y se abre su sesión. */
export async function confirmarCliente(c: Record<string, unknown>, ip: string) {
  const { alias, correo, correo_huella } = datosRegistro(c);
  const codigo = String(c.codigo ?? "").replace(/\D/g, "");
  const [x] = await db().buscar("codigos_clientes", { correo_huella, usado: false }, { campo: "creado", desc: true });
  if (!x || Date.parse(x.expira) < Date.now()) throw new ErrorUsuario("El código venció. Pide uno nuevo.");
  if (x.intentos >= MAX_INTENTOS) throw new ErrorUsuario("Demasiados intentos. Pide un código nuevo.");
  if (codigo.length !== 6 || !firmaValida(`codigo-cliente:${x.id}:${codigo}`, x.codigo_hash)) {
    await db().actualizar("codigos_clientes", x.id, { intentos: x.intentos + 1 });
    throw new ErrorUsuario("El código no es correcto.");
  }
  await db().actualizar("codigos_clientes", x.id, { usado: true });

  return registrarCliente(alias, correo, ip);
}

/** Crea el cliente (o actualiza el alias del que ya existía) y abre su sesión. Solo con el correo ya confirmado. */
export async function registrarCliente(alias: string, correo: string, ip: string) {
  const correo_huella = huella(correo);
  const [previo] = await db().buscar("clientes", { correo_huella });
  const id = previo?.id ?? nuevoId();
  if (previo) await db().actualizar("clientes", id, { alias, version_privacidad: VERSION_PRIVACIDAD });
  else await db().insertar("clientes", [{ id, creado: ahora(), alias, correo_huella, correo_cifrado: cifrarTexto(correo), version_privacidad: VERSION_PRIVACIDAD, ip }]);
  await abrirSesion(id);
  return { alias };
}

/** Si el correo ya confirmado es de un cliente registrado, abre su sesión con el alias que ya tenía. */
export async function ingresarCliente(correo: string): Promise<boolean> {
  const [previo] = await db().buscar("clientes", { correo_huella: huella(correo) });
  if (!previo) return false;
  await abrirSesion(previo.id);
  return true;
}

async function abrirSesion(id: string) {
  const exp = String(Date.now() + DURACION_MS);
  (await cookies()).set(COOKIE, `${id}.${exp}.${firmar(`cliente:${id}:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
}

export async function salirCliente() {
  (await cookies()).delete(COOKIE);
}
