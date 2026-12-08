import { reenviarCodigoCorreo } from "@/lib/servidor/cuentas";
import { responder } from "@/lib/servidor/respuesta";

export async function POST() {
  return responder(reenviarCodigoCorreo);
}
