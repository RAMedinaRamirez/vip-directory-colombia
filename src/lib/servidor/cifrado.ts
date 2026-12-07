import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { claveCifrado, claveSesion } from "./config";

/** AES-256-GCM. Formato: versión(1) + iv(12) + etiqueta(16) + datos. */
export function cifrar(datos: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", claveCifrado(), iv);
  const cuerpo = Buffer.concat([c.update(datos), c.final()]);
  return Buffer.concat([Buffer.from([1]), iv, c.getAuthTag(), cuerpo]);
}

export function descifrar(datos: Buffer): Buffer {
  if (datos[0] !== 1) throw new Error("Formato de cifrado desconocido");
  const iv = datos.subarray(1, 13);
  const tag = datos.subarray(13, 29);
  const d = createDecipheriv("aes-256-gcm", claveCifrado(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(datos.subarray(29)), d.final()]);
}

export const cifrarTexto = (t: string) => cifrar(Buffer.from(t, "utf8")).toString("base64");
export const descifrarTexto = (t: string) => descifrar(Buffer.from(t, "base64")).toString("utf8");

export function firmar(valor: string): string {
  return createHmac("sha256", claveSesion()).update(valor).digest("base64url");
}

export function firmaValida(valor: string, firma: string): boolean {
  const a = Buffer.from(firmar(valor));
  const b = Buffer.from(firma);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function igualesSeguro(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Huella para detectar registros duplicados sin guardar el dato en claro. */
export function huella(t: string): string {
  return createHmac("sha256", claveCifrado()).update(t.trim().toLowerCase()).digest("hex");
}
