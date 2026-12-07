import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { claveAdmin } from "./config";
import { firmaValida, firmar, igualesSeguro } from "./cifrado";

const COOKIE = "vip_admin";
const DURACION_MS = 8 * 3600_000;

/* Límite simple de intentos por IP (en memoria; suficiente para la prueba). */
const intentos = new Map<string, { n: number; hasta: number }>();

export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "desconocida";
}

export async function agenteCliente(): Promise<string> {
  return ((await headers()).get("user-agent") ?? "").slice(0, 300);
}

export async function iniciarSesion(clave: string): Promise<string | null> {
  const ip = await ipCliente();
  const i = intentos.get(ip);
  if (i && i.n >= 5 && i.hasta > Date.now()) return "Demasiados intentos. Espera 15 minutos.";
  await new Promise((r) => setTimeout(r, 600));
  if (!igualesSeguro(clave, claveAdmin())) {
    const n = i && i.hasta > Date.now() ? i.n + 1 : 1;
    intentos.set(ip, { n, hasta: Date.now() + 15 * 60_000 });
    return "Contraseña incorrecta.";
  }
  intentos.delete(ip);
  const exp = String(Date.now() + DURACION_MS);
  (await cookies()).set(COOKIE, `${exp}.${firmar(`admin:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
  return null;
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

export async function esAdmin(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, firma] = v.split(".");
  return !!exp && !!firma && Number(exp) > Date.now() && firmaValida(`admin:${exp}`, firma);
}

/** Para páginas y acciones del administrador. */
export async function exigirAdmin() {
  if (!(await esAdmin())) redirect("/admin/ingresar");
}
