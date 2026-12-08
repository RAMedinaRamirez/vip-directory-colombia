import { editarPerfil } from "@/lib/servidor/registros";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => editarPerfil(await json(req)));
}
