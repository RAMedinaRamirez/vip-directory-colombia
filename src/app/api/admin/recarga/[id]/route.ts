import { db } from "@/lib/servidor/almacen";
import { descifrar } from "@/lib/servidor/cifrado";
import { esAdmin } from "@/lib/servidor/sesion";

/** Comprobante de una recarga, descifrado al vuelo, solo para el administrador. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await esAdmin())) return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const [r] = await db().buscar("recargas", { id });
  if (!r) return new Response("No encontrado", { status: 404 });
  const datos = descifrar(await db().descargarObjeto(r.comprobante_ruta));
  return new Response(new Uint8Array(datos), { headers: { "Content-Type": r.comprobante_mime, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
