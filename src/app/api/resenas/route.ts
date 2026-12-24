import { crearResena } from "@/lib/servidor/resenas";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

/** En Cloudflare se usa la IP que da la propia red, porque x-forwarded-for se puede falsificar. */
export async function POST(req: Request) {
  return responder(async () => crearResena(await json(req), req.headers.get("cf-connecting-ip") ?? (await ipCliente())));
}
