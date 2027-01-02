import { notFound } from "next/navigation";
import { cache } from "react";
import { connection } from "next/server";
import FichaTienda from "@/components/FichaTienda";
import { RUTA_TIENDAS } from "@/data/tiendas";
import { tiendaPublica } from "@/lib/servidor/tiendas";

type Props = { params: Promise<{ slug: string }> };

const cargar = cache(async (slug: string) => {
  await connection();
  return tiendaPublica(slug);
});

export async function generateMetadata({ params }: Props) {
  const t = await cargar((await params).slug);
  if (!t) return { title: "Tienda no encontrada" };
  return { title: `${t.nombre}, sex shop en ${t.ciudad}`, description: t.descripcion.slice(0, 160), alternates: { canonical: `${RUTA_TIENDAS}/${t.slug}` } };
}

/** Página de una tienda. */
export default async function PaginaTienda({ params }: Props) {
  const t = await cargar((await params).slug);
  if (!t) notFound();
  return <FichaTienda tienda={t} />;
}
