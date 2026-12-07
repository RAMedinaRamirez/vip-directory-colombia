import { confirmarArchivo } from "@/lib/servidor/registros";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => confirmarArchivo(await json(req)));
}
