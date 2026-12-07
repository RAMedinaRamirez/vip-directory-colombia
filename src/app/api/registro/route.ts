import { crearRegistro } from "@/lib/servidor/registros";
import { json, responder } from "@/lib/servidor/respuesta";
import { agenteCliente, ipCliente } from "@/lib/servidor/sesion";

export async function POST(req: Request) {
  return responder(async () => crearRegistro(await json(req), await ipCliente(), await agenteCliente()));
}
