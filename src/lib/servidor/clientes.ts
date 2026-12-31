import "server-only";
import { cookies } from "next/headers";
import { VERSION_PRIVACIDAD } from "@/data/legal";
import { LIMITES_RESENA as L, tieneContacto } from "@/data/resenas";
import { ahora, db, nuevoId, type Cliente } from "./almacen";
import { cifrarTexto, firmaValida, firmar, huella } from "./cifrado";
import { ErrorUsuario } from "./errores";

/* Clientes que se registran con alias y correo para escribir reseñas. No tienen contraseña ni acceso a nada más. */

const COOKIE = "vip_cliente";
const DURACION_MS = 90 * 24 * 3600_000;
const DIA_MS = 24 * 3600_000;
const MAX_REGISTROS_DIA = 5;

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

export async function registrarCliente(c: Record<string, unknown>, ip: string) {
  const alias = String(c.alias ?? "").replace(/\s+/g, " ").trim();
  const correo = String(c.correo ?? "").trim().toLowerCase();
  // Campo trampa: las personas no lo ven, los robots lo llenan. Se responde igual, sin guardar ni abrir sesión.
  if (c.sitio) return { alias };

  if (alias.length < L.aliasMin || alias.length > L.aliasMax) throw new ErrorUsuario(`Escribe un alias de ${L.aliasMin} a ${L.aliasMax} letras.`);
  if (tieneContacto(alias)) throw new ErrorUsuario("El alias se publica: no uses tu correo, un enlace ni un teléfono.");
  if (correo.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) throw new ErrorUsuario("Revisa tu correo.");
  if (c.acepto !== true) throw new ErrorUsuario("Confirma que eres mayor de edad y acepta la Política de privacidad.");

  const correo_huella = huella(correo);
  const [previo] = await db().buscar("clientes", { correo_huella });
  let id = previo?.id;
  if (previo) {
    // Mismo correo: es el mismo cliente. No se revela que ya existía ni su alias anterior.
    await db().actualizar("clientes", previo.id, { alias, version_privacidad: VERSION_PRIVACIDAD });
  } else {
    const hoy = (await db().buscar("clientes", { ip })).filter((x) => Date.now() - Date.parse(x.creado) < DIA_MS);
    if (hoy.length >= MAX_REGISTROS_DIA) throw new ErrorUsuario("Demasiados registros desde tu conexión. Intenta mañana.");
    id = nuevoId();
    await db().insertar("clientes", [{ id, creado: ahora(), alias, correo_huella, correo_cifrado: cifrarTexto(correo), version_privacidad: VERSION_PRIVACIDAD, ip }]);
  }

  const exp = String(Date.now() + DURACION_MS);
  (await cookies()).set(COOKIE, `${id}.${exp}.${firmar(`cliente:${id}:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
  return { alias };
}

export async function salirCliente() {
  (await cookies()).delete(COOKIE);
}
