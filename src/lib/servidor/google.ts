import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { aliasAceptado, ingresarCliente, registrarCliente } from "./clientes";
import { cifrarTexto, descifrarTexto, igualesSeguro } from "./cifrado";
import { config, esModoLocal } from "./config";
import { normalizarCorreo } from "./cuentas";
import { ErrorUsuario } from "./errores";

/*
 * «Continuar con Google», solo para clientes que escriben reseñas (OpenID Connect con PKCE).
 * Se pide únicamente el correo. Google no recibe el perfil visitado: va en una cookie cifrada, no en la dirección.
 */

const COOKIE = "vip_google";
const RUTA = "/api/clientes/google";
const VIGENCIA_MS = 10 * 60_000;

type Ida = { paso: "ida"; exp: number; slug: string; estado: string; nonce: string; verificador: string };
type Confirmado = { paso: "confirmado"; exp: number; correo: string };

export const googleConfigurado = () => !!config.googleId && !!config.googleSecreto;
export const slugValido = (s: string) => /^[a-z0-9-]{1,120}$/.test(s);

/** Dirección registrada en Google: siempre la pública, salvo en desarrollo. */
export const origenSitio = (req: Request) => (esModoLocal() ? `http://${req.headers.get("host")}` : config.sitioUrl);
const direccionVuelta = (origen: string) => `${origen}${RUTA}/vuelta`;
const aleatorio = () => randomBytes(32).toString("base64url");

async function guardar(datos: Omit<Ida, "exp"> | Omit<Confirmado, "exp">) {
  (await cookies()).set(COOKIE, cifrarTexto(JSON.stringify({ ...datos, exp: Date.now() + VIGENCIA_MS })), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: RUTA,
    maxAge: VIGENCIA_MS / 1000,
  });
}

async function leer(): Promise<Ida | Confirmado | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  try {
    const d = JSON.parse(descifrarTexto(v)) as Ida | Confirmado;
    return d.exp > Date.now() ? d : null;
  } catch {
    return null;
  }
}

const borrar = async () => void (await cookies()).set(COOKIE, "", { path: RUTA, maxAge: 0 });

/** Prepara el ingreso y devuelve la dirección de Google. */
export async function irAGoogle(slug: string, origen: string): Promise<string> {
  const ida = { paso: "ida" as const, slug, estado: aleatorio(), nonce: aleatorio(), verificador: aleatorio() };
  await guardar(ida);
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: config.googleId,
    redirect_uri: direccionVuelta(origen),
    response_type: "code",
    scope: "openid email",
    state: ida.estado,
    nonce: ida.nonce,
    code_challenge: createHash("sha256").update(ida.verificador).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  })}`;
}

/** Cambia el código por el correo. El token llega directo de Google por TLS, así que basta con revisar sus datos. */
async function correoDeGoogle(codigo: string, ida: Ida, origen: string): Promise<string> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: codigo,
      client_id: config.googleId,
      client_secret: config.googleSecreto,
      redirect_uri: direccionVuelta(origen),
      grant_type: "authorization_code",
      code_verifier: ida.verificador,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const d = (await r.json().catch(() => ({}))) as { id_token?: string; access_token?: string; error?: string };
  if (!r.ok || !d.id_token) throw new Error(`Google respondió ${r.status} ${d.error ?? ""}`);

  // No se vuelve a usar el acceso: se devuelve de una vez, como pide Google. Si falla, vence solo.
  if (d.access_token) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: d.access_token }),
      signal: AbortSignal.timeout(3_000),
    }).catch(() => {});
  }

  const t = JSON.parse(Buffer.from(d.id_token.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  const emisor = t.iss === "https://accounts.google.com" || t.iss === "accounts.google.com";
  if (!emisor || t.aud !== config.googleId || t.nonce !== ida.nonce || Number(t.exp) * 1000 < Date.now()) throw new Error("Token de Google no válido");
  const correo = normalizarCorreo(t.email);
  if (!correo || t.email_verified !== true) throw new Error("La cuenta de Google no tiene un correo verificado");
  return correo;
}

/** Vuelta de Google. Devuelve la ruta del sitio a la que sigue el cliente. */
export async function volverDeGoogle(q: URLSearchParams, origen: string): Promise<string> {
  const ida = await leer();
  await borrar();
  if (ida?.paso !== "ida") return "/buscar";
  const perfil = (vuelta: string) => `/modelos/${ida.slug}?google=${vuelta}#resenas`;
  try {
    const codigo = q.get("code");
    if (!igualesSeguro(q.get("state") ?? "", ida.estado)) throw new Error("Estado de Google distinto");
    if (!codigo) return perfil("error"); // La persona canceló.
    const correo = await correoDeGoogle(codigo, ida, origen);
    if (await ingresarCliente(correo)) return perfil("listo");
    await guardar({ paso: "confirmado", correo });
    return perfil("alias");
  } catch (e) {
    console.error("Google", e);
    return perfil("error");
  }
}

/** Último paso de un cliente nuevo: alias y aceptación. Antes de esto no se guarda nada en la base de datos. */
export async function terminarConGoogle(c: Record<string, unknown>, ip: string) {
  const d = await leer();
  if (d?.paso !== "confirmado") throw new ErrorUsuario("Pasó mucho tiempo. Elige «Usar otro correo» y vuelve a continuar con Google.");
  const r = await registrarCliente(aliasAceptado(c), d.correo, ip);
  await borrar();
  return r;
}
