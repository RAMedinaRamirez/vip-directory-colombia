import { googleConfigurado, irAGoogle, origenSitio, slugValido, terminarConGoogle } from "@/lib/servidor/google";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

const ir = (a: string) => new Response(null, { status: 302, headers: { Location: a, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

/** Lleva al cliente a Google. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const slug = q.get("perfil") ?? "";
  const origen = origenSitio(req);
  if (!slugValido(slug)) return ir(`${origen}/buscar`);
  if (!googleConfigurado()) return ir(`${origen}/modelos/${slug}#resenas`);
  // Google solo vuelve a la dirección pública, y la cookie debe quedar en ese mismo dominio.
  if (req.headers.get("host") !== new URL(origen).host && !q.has("directo")) return ir(`${origen}/api/clientes/google?perfil=${slug}&directo=1`);
  try {
    return ir(await irAGoogle(slug, origen));
  } catch (e) {
    console.error("Google", e);
    return ir(`${origen}/modelos/${slug}?google=error#resenas`);
  }
}

/** Cliente nuevo: alias y aceptación después de que Google confirmó el correo. */
export async function POST(req: Request) {
  return responder(async () => terminarConGoogle(await json(req), req.headers.get("cf-connecting-ip") ?? (await ipCliente())));
}
