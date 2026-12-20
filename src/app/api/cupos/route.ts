import { connection } from "next/server";
import { promocionActual } from "@/lib/servidor/fundadoras";

/** Tramo vigente de la oferta Fundadoras (para la cuenta regresiva pública). */
export async function GET() {
  await connection();
  try {
    return Response.json(await promocionActual(), { headers: { "Cache-Control": "public, max-age=60" } });
  } catch {
    return Response.json({ error: "No disponible" }, { status: 503 });
  }
}
