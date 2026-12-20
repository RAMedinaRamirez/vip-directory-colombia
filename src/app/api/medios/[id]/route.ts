import { db } from "@/lib/servidor/almacen";

/** Fotos y videos públicos: solo de perfiles aprobados. Redirige a una URL temporal. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [a] = await db().buscar("archivos", { id });
  if (!a || !a.subido || a.pendiente || (a.clase !== "foto" && a.clase !== "video")) return new Response("No encontrado", { status: 404 });
  const [r] = await db().buscar("registros", { id: a.registro_id });
  if (!r || r.estado !== "aprobado") return new Response("No encontrado", { status: 404 });
  const url = await db().urlLectura(a.ruta, 600);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, max-age=300" } });
}
