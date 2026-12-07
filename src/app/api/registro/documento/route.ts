import { guardarDocumento } from "@/lib/servidor/registros";
import { responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => guardarDocumento(await req.formData()));
}
