import { revalidatePath } from "next/cache";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { archivosSinMarca, confirmarMarca, prepararMarca } from "@/lib/servidor/multimedia";
import { json, responder } from "@/lib/servidor/respuesta";
import { esAdmin } from "@/lib/servidor/sesion";

/** El panel del administrador pone sola la marca de agua a fotos y videos que se subieron sin ella. */
export async function POST(req: Request) {
  return responder(async () => {
    if (!(await esAdmin())) throw new ErrorUsuario("Tu sesión terminó. Vuelve a ingresar.");
    const c = await json(req);
    if (c.accion === "pendientes") return { pendientes: await archivosSinMarca() };
    if (c.accion === "preparar") return prepararMarca(c);
    if (c.accion !== "confirmar") throw new ErrorUsuario("Acción no válida.");
    await confirmarMarca(c);
    revalidatePath("/", "layout");
  });
}
