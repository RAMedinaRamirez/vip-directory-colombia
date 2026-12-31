import { aliasCliente } from "@/lib/servidor/clientes";
import { nombreModelo } from "@/lib/servidor/cuentas";
import { responder } from "@/lib/servidor/respuesta";

/** Quién tiene la sesión abierta, para el saludo del menú. Sin cookies de sesión no consulta la base de datos. */
export async function GET() {
  return responder(async () => {
    const modelo = await nombreModelo();
    if (modelo) return { tipo: "modelo", nombre: modelo };
    const cliente = await aliasCliente();
    return cliente ? { tipo: "cliente", nombre: cliente } : { tipo: null };
  });
}
