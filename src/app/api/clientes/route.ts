import { confirmarCliente, pedirCodigoCliente, salirCliente } from "@/lib/servidor/clientes";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

/** En Cloudflare se usa la IP que da la propia red, porque x-forwarded-for se puede falsificar. */
const ip = async (req: Request) => req.headers.get("cf-connecting-ip") ?? (await ipCliente());

/** Envía el código al correo. */
export async function POST(req: Request) {
  return responder(async () => pedirCodigoCliente(await json(req), await ip(req)));
}

/** Confirma el código y abre la sesión. */
export async function PUT(req: Request) {
  return responder(async () => confirmarCliente(await json(req), await ip(req)));
}

export async function DELETE() {
  return responder(salirCliente);
}
