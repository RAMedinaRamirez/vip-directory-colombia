import { verificarSms } from "@/lib/servidor/cuentas";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => verificarSms(await json(req)));
}
