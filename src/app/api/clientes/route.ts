import { registrarCliente, salirCliente } from "@/lib/servidor/clientes";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

/** En Cloudflare se usa la IP que da la propia red, porque x-forwarded-for se puede falsificar. */
export async function POST(req: Request) {
  return responder(async () => registrarCliente(await json(req), req.headers.get("cf-connecting-ip") ?? (await ipCliente())));
}

export async function DELETE() {
  return responder(salirCliente);
}
