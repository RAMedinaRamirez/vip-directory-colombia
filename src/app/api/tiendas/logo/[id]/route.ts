import { db } from "@/lib/servidor/almacen";
import { esAdmin } from "@/lib/servidor/sesion";

/** Logo de una tienda: público si está publicada; oculta, solo para el administrador. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const noEncontrado = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return noEncontrado();
  const [t] = await db().buscar("tiendas", { id });
  if (!t?.logo_ruta || !t.logo_mime) return noEncontrado();
  const publica = t.estado === "aprobado";
  if (!publica && !(await esAdmin())) return noEncontrado();
  const origen = await db().leerObjeto(t.logo_ruta);
  if (!origen.ok) return noEncontrado();
  return new Response(origen.body, {
    headers: {
      "Content-Type": t.logo_mime,
      "Cache-Control": publica ? "public, max-age=3600" : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
