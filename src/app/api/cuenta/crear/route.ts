import { crearCuenta } from "@/lib/servidor/cuentas";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

export async function POST(req: Request) {
  return responder(async () => crearCuenta(await json(req), await ipCliente()));
}
