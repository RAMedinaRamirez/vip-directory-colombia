import { borrarFoto, confirmarFoto, elegirPortada, prepararFoto } from "@/lib/servidor/fotosPerfil";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { json, responder } from "@/lib/servidor/respuesta";

const acciones = { preparar: prepararFoto, confirmar: confirmarFoto, borrar: borrarFoto, portada: elegirPortada } as const;

export async function POST(req: Request) {
  return responder(async () => {
    const c = await json(req);
    const fn = acciones[c.accion as keyof typeof acciones];
    if (!fn) throw new ErrorUsuario("Acción no válida.");
    return fn(c);
  });
}
