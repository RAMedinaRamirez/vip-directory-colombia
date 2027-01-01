import { servirLogo } from "@/lib/servidor/negocios";

/** Logo de un club: público si está publicado; pendiente u oculto, solo para el administrador. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return servirLogo("clubes", (await params).id);
}
