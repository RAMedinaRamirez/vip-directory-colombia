import { notFound } from "next/navigation";
import { Suspense } from "react";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";
import { aliasCliente } from "@/lib/servidor/clientes";
import { googleConfigurado } from "@/lib/servidor/google";
import { resenasDelPerfil } from "@/lib/servidor/resenas";
import VistaPerfil from "./VistaPerfil";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = (await perfilesPublicos()).find((x) => x.slug === slug);
  return { title: p ? `${p.nombre}, ${p.ciudad}` : "Perfil" };
}

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ google?: string | string[] }> };

async function Contenido({ params, searchParams }: Props) {
  const { slug } = await params;
  const { google } = await searchParams;
  const todos = await perfilesPublicos();
  const p = todos.find((x) => x.slug === slug);
  if (!p) notFound();
  const [resenas, alias] = await Promise.all([resenasDelPerfil(slug), aliasCliente()]);
  return <VistaPerfil p={p} otros={todos} resenas={resenas} alias={alias} google={{ activo: googleConfigurado(), vuelta: typeof google === "string" ? google : undefined }} />;
}

export default function PaginaPerfil({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando perfil…</div>}>
      <Contenido params={params} searchParams={searchParams} />
    </Suspense>
  );
}
