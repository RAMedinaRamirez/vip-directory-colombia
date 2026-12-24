import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ahora, db, nuevoId, registrarBitacora, type Administrador } from "./almacen";
import { claveArranque } from "./config";
import { firmaValida, firmar, igualesSeguro } from "./cifrado";
import { claveValida, hashClave } from "./cuentas";

const COOKIE = "vip_admin";
const DURACION_MS = 8 * 3600_000;

/** Primera cuenta del panel. Se crea sola en el primer ingreso (ver iniciarSesion). */
export const USUARIO_INICIAL = "AdminDirectory";
export const MIN_CLAVE_ADMIN = 12;

/* Límite simple de intentos por IP y por usuario (en memoria). */
const intentos = new Map<string, { n: number; hasta: number }>();
function bloqueado(clave: string) {
  const i = intentos.get(clave);
  return !!i && i.n >= 5 && i.hasta > Date.now();
}
function fallo(clave: string) {
  const i = intentos.get(clave);
  const n = i && i.hasta > Date.now() ? i.n + 1 : 1;
  intentos.set(clave, { n, hasta: Date.now() + 15 * 60_000 });
}

export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "desconocida";
}

export async function agenteCliente(): Promise<string> {
  return ((await headers()).get("user-agent") ?? "").slice(0, 300);
}

export const mismoUsuario = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export async function buscarAdministrador(usuario: string): Promise<Administrador | null> {
  const todos = await db().buscar("administradores");
  return todos.find((a) => mismoUsuario(a.usuario, usuario)) ?? null;
}

/**
 * Ingreso con usuario y contraseña. Mientras no exista ningún administrador,
 * el usuario AdminDirectory entra con la contraseña de arranque (secreto ADMIN_PASSWORD)
 * y queda obligado a crear su propia contraseña.
 */
export async function iniciarSesion(usuario: string, clave: string): Promise<{ error: string } | { admin: Administrador }> {
  const ip = await ipCliente();
  const u = usuario.trim().slice(0, 40);
  const claveUsuario = `u:${u.toLowerCase()}`;
  if (bloqueado(ip) || bloqueado(claveUsuario)) return { error: "Demasiados intentos. Espera 15 minutos." };
  await new Promise((r) => setTimeout(r, 600));

  let admin = await buscarAdministrador(u);
  let valido = false;
  if (admin) {
    valido = admin.activo && (await claveValida(clave, admin.clave_hash));
  } else if (mismoUsuario(u, USUARIO_INICIAL) && (await db().buscar("administradores")).length === 0) {
    const arranque = claveArranque();
    if (arranque && igualesSeguro(clave, arranque)) {
      admin = {
        id: nuevoId(), creado: ahora(), usuario: USUARIO_INICIAL, clave_hash: await hashClave(clave),
        correo: null, recibe_avisos: true, activo: true, debe_cambiar_clave: true, ultimo_ingreso: null,
      };
      await db().insertar("administradores", [admin]);
      await registrarBitacora(null, "admin_creado", `${USUARIO_INICIAL} (primer ingreso) · IP ${ip}`);
      valido = true;
    }
  }
  if (!admin || !valido) {
    fallo(ip);
    fallo(claveUsuario);
    return { error: "Usuario o contraseña incorrectos." };
  }
  intentos.delete(ip);
  intentos.delete(claveUsuario);
  await db().actualizar("administradores", admin.id, { ultimo_ingreso: ahora() });
  const exp = String(Date.now() + DURACION_MS);
  (await cookies()).set(COOKIE, `${admin.id}.${exp}.${firmar(`admin:${admin.id}:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
  return { admin };
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

export async function adminActual(): Promise<Administrador | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [id, exp, firma] = v.split(".");
  if (!id || !exp || !firma || Number(exp) < Date.now() || !firmaValida(`admin:${id}:${exp}`, firma)) return null;
  const [a] = await db().buscar("administradores", { id });
  return a && a.activo ? a : null;
}

export async function esAdmin(): Promise<boolean> {
  return !!(await adminActual());
}

/** Para páginas y acciones del administrador. Si debe cambiar la contraseña, lo lleva a «Mi cuenta». */
export async function exigirAdmin(opciones: { permitirCambioPendiente?: boolean } = {}): Promise<Administrador> {
  const a = await adminActual();
  if (!a) redirect("/admin/ingresar");
  if (a.debe_cambiar_clave && !opciones.permitirCambioPendiente) redirect("/admin/cuenta");
  return a;
}
