import { rutaMini, tieneMarca } from "@/lib/medios";
import { db } from "@/lib/servidor/almacen";
import { descifrar } from "@/lib/servidor/cifrado";
import { esAdmin } from "@/lib/servidor/sesion";

/** Archivos privados para el administrador (documentos descifrados al vuelo). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await esAdmin())) return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const [a] = await db().buscar("archivos", { id });
  if (!a) return new Response("No encontrado", { status: 404 });
  if (a.cifrado) {
    const datos = descifrar(await db().descargarObjeto(a.ruta));
    return new Response(new Uint8Array(datos), { headers: { "Content-Type": a.mime, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  }
  const ruta = tieneMarca(a.ruta) && new URL(req.url).searchParams.get("v") === "mini" ? rutaMini(a.ruta) : a.ruta;
  return new Response(null, { status: 302, headers: { Location: await db().urlLectura(ruta, 300), "Cache-Control": "no-store" } });
}
