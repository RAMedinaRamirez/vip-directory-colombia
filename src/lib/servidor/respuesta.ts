import "server-only";
import { ErrorUsuario } from "./registros";

export async function responder(fn: () => Promise<unknown>) {
  try {
    const datos = await fn();
    return Response.json(datos ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof ErrorUsuario) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Error del servidor. Intenta de nuevo en unos minutos." }, { status: 500 });
  }
}

export async function json(req: Request): Promise<Record<string, unknown>> {
  try {
    const c = await req.json();
    return c && typeof c === "object" ? c : {};
  } catch {
    throw new ErrorUsuario("Solicitud no válida.");
  }
}
