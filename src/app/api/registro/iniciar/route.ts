import { iniciarBorrador } from "@/lib/servidor/registros";
import { responder } from "@/lib/servidor/respuesta";
import { agenteCliente, ipCliente } from "@/lib/servidor/sesion";

export async function POST() {
  return responder(async () => iniciarBorrador(await ipCliente(), await agenteCliente()));
}
