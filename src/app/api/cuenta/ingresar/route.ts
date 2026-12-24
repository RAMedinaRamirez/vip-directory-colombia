import { ingresar } from "@/lib/servidor/cuentas";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { json, responder } from "@/lib/servidor/respuesta";
import { iniciarSesion, ipCliente } from "@/lib/servidor/sesion";

/**
 * Ingreso único: con un correo entra una modelo; con un usuario (sin @) entra un administrador
 * y se le envía al panel /admin.
 */
export async function POST(req: Request) {
  return responder(async () => {
    const cuerpo = await json(req);
    const id = typeof cuerpo.correo === "string" ? cuerpo.correo.trim() : "";
    if (id && !id.includes("@")) {
      const r = await iniciarSesion(id, typeof cuerpo.clave === "string" ? cuerpo.clave : "");
      if ("error" in r) throw new ErrorUsuario(r.error);
      return { admin: true, destino: r.admin.debe_cambiar_clave ? "/admin/cuenta" : "/admin" };
    }
    return ingresar(cuerpo, await ipCliente());
  });
}
