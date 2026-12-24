import { rutaMini, tieneMarca } from "@/lib/medios";
import { db } from "@/lib/servidor/almacen";
import { cuentaActual } from "@/lib/servidor/cuentas";
import { miRegistro } from "@/lib/servidor/registros";

/** Fotos y videos propios (también los que esperan revisión), solo para la dueña de la cuenta. Nunca documentos. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const cuenta = await cuentaActual();
  if (!cuenta) return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const r = await miRegistro(cuenta.id);
  const [a] = r ? await db().buscar("archivos", { id, registro_id: r.id }) : [];
  if (!a || !a.subido || (a.clase !== "foto" && a.clase !== "video")) return new Response("No encontrado", { status: 404 });
  const ruta = tieneMarca(a.ruta) && new URL(req.url).searchParams.get("v") === "mini" ? rutaMini(a.ruta) : a.ruta;
  return new Response(null, { status: 302, headers: { Location: await db().urlLectura(ruta, 600), "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
