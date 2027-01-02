import "server-only";
import { ciudadValida } from "@/data/colombia";
import { slugify } from "@/lib/slug";
import { config } from "./config";

/** Sugerencias de direcciones de Google (Places API). Sin GOOGLE_MAPS_API_KEY no hay sugerencias y la dirección se escribe a mano. */

export interface Sugerencia { direccion: string; zona: string }

/** Búsquedas por conexión cada 10 minutos. El tope del gasto es la cuota diaria puesta en Google; esto solo frena abusos. */
const POR_IP = 60;
const porIp = new Map<string, { desde: number; n: number }>();
function excedido(ip: string): boolean {
  const ahora = Date.now();
  if (porIp.size > 5000) porIp.clear();
  const v = porIp.get(ip);
  if (!v || ahora - v.desde > 600_000) { porIp.set(ip, { desde: ahora, n: 1 }); return false; }
  return ++v.n > POR_IP;
}

type Respuesta = { suggestions?: Array<{ placePrediction?: { structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } } } }> };

/** Sin `sugerencias` no se pudo buscar; con la lista vacía, Google no encontró la dirección. A Google solo llegan el texto de la dirección y la ciudad: ni la IP ni otros datos de quien registra. */
export async function sugerirDirecciones(c: Record<string, unknown>, ip: string): Promise<{ activo: boolean; sugerencias?: Sugerencia[] }> {
  if (!config.googleMapsKey) return { activo: false, sugerencias: [] };
  const texto = typeof c.texto === "string" ? c.texto.trim().slice(0, 120) : "";
  const departamento = String(c.departamento ?? "");
  const ciudad = String(c.ciudad ?? "");
  if (texto.length < 5 || !ciudadValida(departamento, ciudad) || excedido(ip)) return { activo: true };
  try {
    const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": config.googleMapsKey, "X-Goog-FieldMask": "suggestions.placePrediction.structuredFormat" },
      body: JSON.stringify({
        input: `${texto}, ${ciudad}, ${departamento}`, languageCode: "es", includedRegionCodes: ["co"],
        includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) throw new Error(`Google respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const d = (await r.json()) as Respuesta;
    const lugar = slugify(ciudad);
    const sugerencias = (d.suggestions ?? [])
      .map((s) => ({ direccion: s.placePrediction?.structuredFormat?.mainText?.text ?? "", zona: s.placePrediction?.structuredFormat?.secondaryText?.text ?? "" }))
      // Solo direcciones de la ciudad elegida: así la sugerencia nunca contradice el resto del formulario.
      .filter((s) => s.direccion && `-${slugify(s.zona)}-`.includes(`-${lugar}-`));
    return { activo: true, sugerencias: sugerencias.slice(0, 5) };
  } catch (e) {
    console.error("Sugerencias de direcciones", e);
    return { activo: true };
  }
}
