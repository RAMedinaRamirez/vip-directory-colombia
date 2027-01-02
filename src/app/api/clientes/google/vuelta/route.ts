import { origenSitio, volverDeGoogle } from "@/lib/servidor/google";

/** Aquí regresa el cliente desde Google (es la dirección registrada en Google Cloud). */
export async function GET(req: Request) {
  const origen = origenSitio(req);
  const ruta = await volverDeGoogle(new URL(req.url).searchParams, origen);
  return new Response(null, { status: 302, headers: { Location: `${origen}${ruta}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
