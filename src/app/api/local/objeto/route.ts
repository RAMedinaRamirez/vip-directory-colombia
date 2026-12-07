import { esModoLocal } from "@/lib/servidor/config";
import { db } from "@/lib/servidor/almacen";
import { firmaValida } from "@/lib/servidor/cifrado";

/** Solo en modo local: imita las URL firmadas de Supabase Storage. */
function validar(req: Request, accion: "subir" | "leer") {
  if (!esModoLocal()) return null;
  const u = new URL(req.url);
  const ruta = u.searchParams.get("ruta") ?? "";
  const exp = u.searchParams.get("exp") ?? "";
  const firma = u.searchParams.get("firma") ?? "";
  if (Number(exp) < Date.now() || !firmaValida(`${accion}:${ruta}:${exp}`, firma)) return null;
  return ruta;
}

export async function PUT(req: Request) {
  const ruta = validar(req, "subir");
  if (!ruta) return new Response("No autorizado", { status: 403 });
  await db().subirObjeto(ruta, Buffer.from(await req.arrayBuffer()), req.headers.get("content-type") ?? "");
  return Response.json({ Key: ruta });
}

export async function GET(req: Request) {
  const ruta = validar(req, "leer");
  if (!ruta) return new Response("No autorizado", { status: 403 });
  const tipos: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime" };
  const datos = await db().descargarObjeto(ruta);
  return new Response(new Uint8Array(datos), { headers: { "Content-Type": tipos[ruta.split(".").pop() ?? ""] ?? "application/octet-stream", "Cache-Control": "private, no-store" } });
}
