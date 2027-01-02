import { servirFoto } from "@/lib/servidor/negocios";

/** Foto de un negocio: pública si está aprobada y el negocio publicado; si no, solo para el administrador. */
export async function GET(_req: Request, { params }: { params: Promise<{ tabla: string; id: string; foto: string }> }) {
  const { tabla, id, foto } = await params;
  return servirFoto(tabla, id, foto);
}
