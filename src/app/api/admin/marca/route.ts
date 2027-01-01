import { revalidatePath } from "next/cache";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { archivosPorPreparar, confirmarVersion, prepararVersion } from "@/lib/servidor/multimedia";
import { json, responder } from "@/lib/servidor/respuesta";
import { esAdmin } from "@/lib/servidor/sesion";

/** El panel del administrador optimiza solo, sin pulsar nada, las fotos y videos que se subieron sin convertir. */
export async function POST(req: Request) {
  return responder(async () => {
    if (!(await esAdmin())) throw new ErrorUsuario("Tu sesión terminó. Vuelve a ingresar.");
    const c = await json(req);
    if (c.accion === "pendientes") return { pendientes: await archivosPorPreparar() };
    if (c.accion === "preparar") return prepararVersion(c);
    if (c.accion !== "confirmar") throw new ErrorUsuario("Acción no válida.");
    await confirmarVersion(c);
    revalidatePath("/", "layout");
  });
}
