import { verificarCorreo } from "@/lib/servidor/cuentas";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => verificarCorreo(await json(req)));
}
