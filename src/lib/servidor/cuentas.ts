import "server-only";
import { randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ahora, db, nuevoId, type Cuenta } from "./almacen";
import { cifrarTexto, descifrarTexto, firmaValida, firmar, huella } from "./cifrado";
import { ErrorUsuario } from "./errores";
import { enviarCorreo, enviarSms } from "./mensajes";
import { normalizarTelefono } from "@/lib/telefono";

/* ───────────── Contraseñas (PBKDF2-SHA256 con Web Crypto) ───────────── */

const ITERACIONES = 100_000;

async function derivar(clave: string, sal: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal as BufferSource, iterations: iter }, base, 256);
  return Buffer.from(bits);
}

export async function hashClave(clave: string) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const h = await derivar(clave, sal, ITERACIONES);
  return `pbkdf2$${ITERACIONES}$${Buffer.from(sal).toString("base64url")}$${h.toString("base64url")}`;
}

export async function claveValida(clave: string, guardado: string) {
  const [alg, iter, sal, h] = guardado.split("$");
  if (alg !== "pbkdf2" || !iter || !sal || !h) return false;
  const calc = await derivar(clave, Buffer.from(sal, "base64url"), Number(iter));
  const esperado = Buffer.from(h, "base64url");
  return calc.length === esperado.length && timingSafeEqual(calc, esperado);
}

/* ───────────── Sesión de la modelo ───────────── */

const COOKIE = "vip_cuenta";
const DURACION_MS = 30 * 24 * 3600_000;

export async function abrirSesion(cuentaId: string) {
  const exp = String(Date.now() + DURACION_MS);
  (await cookies()).set(COOKIE, `${cuentaId}.${exp}.${firmar(`cuenta:${cuentaId}:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
}

export async function cerrarSesionCuenta() {
  (await cookies()).delete(COOKIE);
}

export async function cuentaActual(): Promise<Cuenta | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [id, exp, firma] = v.split(".");
  if (!id || !exp || !firma || Number(exp) < Date.now() || !firmaValida(`cuenta:${id}:${exp}`, firma)) return null;
  const [c] = await db().buscar("cuentas", { id });
  return c ?? null;
}

export async function exigirCuenta(opciones: { correoVerificado?: boolean } = {}) {
  const c = await cuentaActual();
  if (!c) throw new ErrorUsuario("Tu sesión terminó. Ingresa de nuevo.");
  if (opciones.correoVerificado !== false && !c.correo_verificado) throw new ErrorUsuario("Primero verifica tu correo.");
  return c;
}

/* ───────────── Límites simples en memoria ───────────── */

const ventanas = new Map<string, number[]>();
function limitar(clave: string, max: number, ms: number, mensaje: string) {
  const t = Date.now();
  const lista = (ventanas.get(clave) ?? []).filter((x) => t - x < ms);
  if (lista.length >= max) throw new ErrorUsuario(mensaje);
  lista.push(t);
  ventanas.set(clave, lista);
}

/* ───────────── Normalización ───────────── */

export const normalizarCorreo = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().slice(0, 160) : "");

export { normalizarTelefono };

export const huellaTelefono = (tel: string) => huella(`tel:${normalizarTelefono(tel)}`);

/* ───────────── Códigos de verificación ───────────── */

const VIGENCIA_MS = 10 * 60_000;

async function crearCodigo(cuenta: Cuenta, canal: "correo" | "sms", destino: string) {
  limitar(`codigo:${cuenta.id}:${canal}`, 5, 3600_000, "Pediste demasiados códigos. Espera un rato e intenta de nuevo.");
  const previos = await db().buscar("codigos", { cuenta_id: cuenta.id, canal, usado: false });
  const reciente = previos.find((c) => Date.now() - Date.parse(c.creado) < 45_000);
  if (reciente) throw new ErrorUsuario("Espera unos segundos antes de pedir otro código.");
  for (const c of previos) await db().actualizar("codigos", c.id, { usado: true });
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db().insertar("codigos", [{
    id: nuevoId(), creado: ahora(), cuenta_id: cuenta.id, canal, destino_cifrado: cifrarTexto(destino),
    codigo_hash: firmar(`codigo:${cuenta.id}:${canal}:${codigo}`), expira: new Date(Date.now() + VIGENCIA_MS).toISOString(), intentos: 0, usado: false,
  }]);
  return codigo;
}

/** Comprueba el código y devuelve el destino (correo o teléfono) al que se envió. */
async function comprobarCodigo(cuenta: Cuenta, canal: "correo" | "sms", codigo: unknown) {
  const limpio = typeof codigo === "string" ? codigo.replace(/\D/g, "") : "";
  const [c] = (await db().buscar("codigos", { cuenta_id: cuenta.id, canal, usado: false })).sort((a, b) => b.creado.localeCompare(a.creado));
  if (!c || Date.parse(c.expira) < Date.now()) throw new ErrorUsuario("El código venció. Pide uno nuevo.");
  if (c.intentos >= 5) throw new ErrorUsuario("Demasiados intentos. Pide un código nuevo.");
  if (limpio.length !== 6 || !firmaValida(`codigo:${cuenta.id}:${canal}:${limpio}`, c.codigo_hash)) {
    await db().actualizar("codigos", c.id, { intentos: c.intentos + 1 });
    throw new ErrorUsuario("El código no es correcto.");
  }
  await db().actualizar("codigos", c.id, { usado: true });
  return descifrarTexto(c.destino_cifrado);
}

/* ───────────── Acciones ───────────── */

export async function crearCuenta(cuerpo: Record<string, unknown>, ip: string) {
  limitar(`crear:${ip}`, 8, 3600_000, "Demasiados intentos desde tu conexión. Intenta más tarde.");
  const correo = normalizarCorreo(cuerpo.correo);
  const clave = typeof cuerpo.clave === "string" ? cuerpo.clave : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) throw new ErrorUsuario("Revisa el correo electrónico.");
  if (clave.length < 8 || clave.length > 128) throw new ErrorUsuario("La contraseña debe tener al menos 8 caracteres.");
  let [cuenta] = await db().buscar("cuentas", { correo });
  if (cuenta) {
    if (cuenta.correo_verificado) throw new ErrorUsuario("Ya existe una cuenta con este correo. Ingresa desde «Ingresar».");
    // Cuenta sin verificar: se puede reintentar con la misma contraseña.
    if (!(await claveValida(clave, cuenta.clave_hash))) throw new ErrorUsuario("Ya empezaste un registro con este correo. Usa la misma contraseña.");
  } else {
    cuenta = { id: nuevoId(), creado: ahora(), correo, clave_hash: await hashClave(clave), correo_verificado: false, telefono_huella: null, ultimo_ingreso: null };
    await db().insertar("cuentas", [cuenta]);
  }
  await abrirSesion(cuenta.id);
  await enviarCodigoCorreo(cuenta);
  return { correo };
}

async function enviarCodigoCorreo(cuenta: Cuenta) {
  const codigo = await crearCodigo(cuenta, "correo", cuenta.correo);
  await enviarCorreo(cuenta.correo, `Tu código: ${codigo}`, `Tu código de verificación de VIP Directory Colombia es ${codigo}. Vence en 10 minutos. Si no lo pediste, ignora este correo.`);
}

export async function reenviarCodigoCorreo() {
  const c = await exigirCuenta({ correoVerificado: false });
  if (c.correo_verificado) return { verificado: true };
  await enviarCodigoCorreo(c);
  return { verificado: false };
}

export async function verificarCorreo(cuerpo: Record<string, unknown>) {
  const c = await exigirCuenta({ correoVerificado: false });
  if (!c.correo_verificado) {
    await comprobarCodigo(c, "correo", cuerpo.codigo);
    await db().actualizar("cuentas", c.id, { correo_verificado: true });
  }
  return { correo: c.correo };
}

export async function enviarCodigoSms(cuerpo: Record<string, unknown>, ip: string) {
  const c = await exigirCuenta();
  const tel = normalizarTelefono(cuerpo.telefono);
  if (!tel) throw new ErrorUsuario("Escribe un celular válido, por ejemplo 300 123 4567.");
  limitar(`sms:${ip}`, 10, 3600_000, "Demasiados SMS desde tu conexión. Intenta más tarde.");
  const codigo = await crearCodigo(c, "sms", tel);
  await enviarSms(tel, `VIP Directory: tu código es ${codigo}. Vence en 10 minutos.`);
  return { telefono: tel };
}

export async function verificarSms(cuerpo: Record<string, unknown>) {
  const c = await exigirCuenta();
  const tel = await comprobarCodigo(c, "sms", cuerpo.codigo);
  await db().actualizar("cuentas", c.id, { telefono_huella: huellaTelefono(tel) });
  return { telefono: tel };
}

const intentosIngreso = new Map<string, { n: number; hasta: number }>();

export async function ingresar(cuerpo: Record<string, unknown>, ip: string) {
  const correo = normalizarCorreo(cuerpo.correo);
  const clave = typeof cuerpo.clave === "string" ? cuerpo.clave : "";
  const k = `${ip}:${correo}`;
  const i = intentosIngreso.get(k);
  if (i && i.n >= 5 && i.hasta > Date.now()) throw new ErrorUsuario("Demasiados intentos. Espera 15 minutos.");
  const [c] = correo ? await db().buscar("cuentas", { correo }) : [];
  if (!c || !(await claveValida(clave, c.clave_hash))) {
    intentosIngreso.set(k, { n: i && i.hasta > Date.now() ? i.n + 1 : 1, hasta: Date.now() + 15 * 60_000 });
    throw new ErrorUsuario("Correo o contraseña incorrectos.");
  }
  intentosIngreso.delete(k);
  await db().actualizar("cuentas", c.id, { ultimo_ingreso: ahora() });
  await abrirSesion(c.id);
  return { correoVerificado: c.correo_verificado };
}

/** Nombre para saludar a la modelo con sesión abierta: el artístico o, si aún no tiene perfil, el inicio de su correo. */
export async function nombreModelo(): Promise<string | null> {
  const c = await cuentaActual();
  if (!c) return null;
  const [r] = await db().buscar("registros", { cuenta_id: c.id });
  return r?.perfil.artistico || c.correo.split("@")[0];
}

/** Estado para el formulario (sin datos sensibles). */
export async function estadoCuenta(smsExigido: boolean) {
  const c = await cuentaActual();
  if (!c) return { sesion: false, smsExigido };
  const [r] = await db().buscar("registros", { cuenta_id: c.id });
  return { sesion: true, correo: c.correo, correoVerificado: c.correo_verificado, registro: r ? r.estado : null, smsExigido };
}
