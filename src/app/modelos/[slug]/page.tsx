import { notFound } from "next/navigation";
import { buscarPerfil, perfiles } from "@/data/perfiles";
import VistaPerfil from "./VistaPerfil";

export function generateStaticParams() {
  return perfiles.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = buscarPerfil((await params).slug);
  return { title: p ? `${p.nombre}, ${p.ciudad}` : "Perfil" };
}

export default async function PaginaPerfil({ params }: { params: Promise<{ slug: string }> }) {
  const p = buscarPerfil((await params).slug);
  if (!p) notFound();
  return <VistaPerfil p={p} />;
}
