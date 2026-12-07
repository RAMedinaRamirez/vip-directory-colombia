import { notFound } from "next/navigation";
import { Suspense } from "react";
import Directorio from "@/app/buscar/Directorio";
import { buscarCiudad, ciudades } from "@/data/colombia";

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
    <Suspense>
      <Directorio ciudadFija={{ nombre: c.nombre, departamento: c.departamento }} />
    </Suspense>
  );
}
