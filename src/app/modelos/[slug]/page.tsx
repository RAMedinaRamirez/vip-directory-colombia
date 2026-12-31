import { notFound } from "next/navigation";
import { Suspense } from "react";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";
import { aliasCliente } from "@/lib/servidor/clientes";
import { resenasDelPerfil } from "@/lib/servidor/resenas";
import VistaPerfil from "./VistaPerfil";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = (await perfilesPublicos()).find((x) => x.slug === slug);
  return { title: p ? `${p.nombre}, ${p.ciudad}` : "Perfil" };
}

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const todos = await perfilesPublicos();
  const p = todos.find((x) => x.slug === slug);
  if (!p) notFound();
  const [resenas, alias] = await Promise.all([resenasDelPerfil(slug), aliasCliente()]);
  return <VistaPerfil p={p} otros={todos} resenas={resenas} alias={alias} />;
}

export default function PaginaPerfil({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando perfil…</div>}>
      <Contenido params={params} />
    </Suspense>
  );
}
