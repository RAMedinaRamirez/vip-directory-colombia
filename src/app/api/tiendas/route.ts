import { recibirNegocio } from "@/lib/servidor/negocios";
import { crearTienda } from "@/lib/servidor/tiendas";

/** Registro público de tiendas, sin cuenta. Se publica al enviarse; el administrador puede ocultarla. */
export const POST = (req: Request) => recibirNegocio(req, crearTienda);
