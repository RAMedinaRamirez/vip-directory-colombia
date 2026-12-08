import { estadoCuenta } from "@/lib/servidor/cuentas";
import { smsExigido } from "@/lib/servidor/mensajes";
import { responder } from "@/lib/servidor/respuesta";

export async function GET() {
  return responder(async () => estadoCuenta(smsExigido()));
}
