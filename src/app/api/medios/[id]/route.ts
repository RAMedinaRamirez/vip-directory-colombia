import { getCloudflareContext } from "@opennextjs/cloudflare";
import { rutaMini, tieneMarca } from "@/lib/medios";
import { db } from "@/lib/servidor/almacen";

const noEncontrado = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Caché de Cloudflare (no existe en desarrollo local). */
function cacheBorde() {
  try {
    const c = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    return c ? { cache: c, ctx: getCloudflareContext().ctx } : null;
  } catch {
    return null;
  }
}

/**
 * Fotos y videos públicos: solo de perfiles aprobados. El permiso se revisa en cada petición;
 * las fotos salen de la caché de Cloudflare para no volver a pedirlas al almacenamiento.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Solo se entregan dentro de la página: no al abrir la dirección en otra pestaña ni desde otros sitios.
  const destino = req.headers.get("sec-fetch-dest");
  const vary = { Vary: "Sec-Fetch-Dest, Sec-Fetch-Site" };
  if ((destino && destino !== "image" && destino !== "video") || req.headers.get("sec-fetch-site") === "cross-site") {
    return new Response("Contenido protegido", { status: 403, headers: { "Cache-Control": "no-store", ...vary } });
  }

  const { id } = await params;
  const [a] = await db().buscar("archivos", { id });
  if (!a || !a.subido || a.pendiente || (a.clase !== "foto" && a.clase !== "video")) return noEncontrado();
  const [r] = await db().buscar("registros", { id: a.registro_id });
  if (!r || r.estado !== "aprobado") return noEncontrado();

  const mini = tieneMarca(a.ruta) && new URL(req.url).searchParams.get("v") === "mini";
  const ruta = mini ? rutaMini(a.ruta) : a.ruta;
  const esImagen = mini || a.clase === "foto";
  const borde = esImagen ? cacheBorde() : null;
  const clave = `https://medios.interno/${ruta}`;

  let origen = await borde?.cache.match(clave);
  if (!origen) {
    origen = await db().leerObjeto(ruta, esImagen ? null : req.headers.get("range"));
    if (origen.status === 416) return new Response(null, { status: 416, headers: { "Content-Range": origen.headers.get("content-range") ?? "" } });
    if (!origen.ok) return noEncontrado();
    if (borde) {
      const copia = new Response(origen.clone().body, { headers: { "Cache-Control": "public, max-age=86400", "Content-Length": origen.headers.get("content-length") ?? "" } });
      borde.ctx.waitUntil(borde.cache.put(clave, copia).catch(() => {}));
    }
  }

  const headers = new Headers({
    "Content-Type": mini ? "image/jpeg" : a.mime,
    "Cache-Control": "private, max-age=86400",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
    ...vary,
  });
  for (const h of ["content-length", "content-range"]) {
    const v = origen.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (!esImagen) headers.set("Accept-Ranges", "bytes");
  return new Response(origen.body, { status: origen.status, headers });
}
