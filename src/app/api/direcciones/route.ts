import { headers } from "next/headers";
import { sugerirDirecciones } from "@/lib/servidor/direcciones";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

/** Sugerencias mientras se escribe la dirección de un negocio. Solo para el formulario de este sitio. */
export const POST = (req: Request) =>
  responder(async () => {
    const h = await headers();
    if ((h.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return { activo: false, sugerencias: [] };
    return sugerirDirecciones(await json(req), h.get("cf-connecting-ip") || (await ipCliente()));
  });
