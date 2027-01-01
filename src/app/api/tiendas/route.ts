import { headers } from "next/headers";
import { MAX_LOGO } from "@/data/tiendas";
import { ErrorUsuario } from "@/lib/servidor/errores";
import { responder } from "@/lib/servidor/respuesta";
import { agenteCliente, ipCliente } from "@/lib/servidor/sesion";
import { crearTienda } from "@/lib/servidor/tiendas";

/** Registro público de tiendas, sin cuenta. Se publica al enviarse; el administrador puede ocultarla. */
export async function POST(req: Request) {
  return responder(async () => {
    const tamano = Number(req.headers.get("content-length"));
    if (!tamano || tamano > MAX_LOGO + 64 * 1024) throw new ErrorUsuario("El logo pesa demasiado.");
    const form = await req.formData().catch(() => { throw new ErrorUsuario("Solicitud no válida."); });
    // La IP que pone Cloudflare no la puede falsear quien envía el formulario.
    const ip = (await headers()).get("cf-connecting-ip") || (await ipCliente());
    return crearTienda(form, ip, await agenteCliente());
  });
}
