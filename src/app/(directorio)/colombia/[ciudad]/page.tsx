import { notFound } from "next/navigation";
import { Suspense } from "react";
import Directorio from "@/app/(directorio)/buscar/Directorio";
import { buscarCiudad, ciudades } from "@/data/colombia";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";

export function generateStaticParams() {
  return ciudades.map((c) => ({ ciudad: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ ciudad: string }> }) {
  const c = buscarCiudad((await params).ciudad);
  return { title: c ? `Perfiles en ${c.nombre}` : "Ciudad" };
}

export default async function PaginaCiudad({ params }: { params: Promise<{ ciudad: string }> }) {
  const c = buscarCiudad((await params).ciudad);
  if (!c) notFound();
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando directorio…</div>}>
      <Contenido ciudadFija={{ nombre: c.nombre, departamento: c.departamento }} />
    </Suspense>
  );
}

async function Contenido({ ciudadFija }: { ciudadFija: { nombre: string; departamento: string } }) {
  return <Directorio perfiles={await perfilesPublicos()} ciudadFija={ciudadFija} />;
}
