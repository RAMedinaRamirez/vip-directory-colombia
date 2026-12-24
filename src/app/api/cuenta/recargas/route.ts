import { revalidatePath } from "next/cache";
import { solicitarRecarga } from "@/lib/servidor/recargas";
import { responder } from "@/lib/servidor/respuesta";
import { ErrorUsuario } from "@/lib/servidor/errores";

export async function POST(req: Request) {
  return responder(async () => {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ErrorUsuario("Solicitud no válida.");
    }
    const res = await solicitarRecarga(form);
    revalidatePath("/mi-perfil/recargar");
    return res;
  });
}
