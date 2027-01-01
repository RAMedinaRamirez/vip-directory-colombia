import { servirLogo } from "@/lib/servidor/negocios";

/** Logo de una tienda: público si está publicada; oculta, solo para el administrador. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return servirLogo("tiendas", (await params).id);
}
