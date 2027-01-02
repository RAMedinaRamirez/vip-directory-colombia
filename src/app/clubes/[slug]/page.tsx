import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { connection } from "next/server";
import EnlacesNegocio from "@/components/EnlacesNegocio";
import FotosNegocio from "@/components/FotosNegocio";
import MapaNegocio from "@/components/MapaNegocio";
import { RUTA_CLUBES, textoTipo } from "@/data/clubes";
import { clubPublico } from "@/lib/servidor/clubes";

type Props = { params: Promise<{ slug: string }> };

const cargar = cache(async (slug: string) => {
  await connection();
  return clubPublico(slug);
});

export async function generateMetadata({ params }: Props) {
  const c = await cargar((await params).slug);
  if (!c) return { title: "Lugar no encontrado" };
  return { title: `${c.nombre}, ${textoTipo(c.tipo).toLowerCase()} en ${c.ciudad}`, description: c.descripcion.slice(0, 160), alternates: { canonical: `${RUTA_CLUBES}/${c.slug}` } };
}

/** Página de un club o reservado. */
export default async function PaginaClub({ params }: Props) {
  const c = await cargar((await params).slug);
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-5xl px-5 pt-10">
      <Link href={RUTA_CLUBES} className="text-sm text-champagne hover:underline">← Todos los clubes y reservados</Link>
      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        {c.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.logo} alt={`Logo de ${c.nombre}`} className="h-28 w-28 shrink-0 rounded-2xl border border-grafito bg-carbon object-contain sm:h-36 sm:w-36" />
        )}
        <div className="min-w-0">
        <h1 className="font-display text-4xl leading-tight break-words sm:text-5xl">{c.nombre}</h1>
        <p className="mt-2 text-niebla">{c.ciudad === "Bogotá" ? c.departamento : `${c.ciudad}, ${c.departamento}`}</p>
        <p className="mt-3 inline-block rounded-full border border-champagne/50 px-3 py-0.5 font-label text-xs tracking-wide text-champagne">{textoTipo(c.tipo)}</p>
        </div>
      </header>
      <FotosNegocio nombre={c.nombre} fachada={c.fachada} fotos={c.fotos} />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 lg:order-1">
          <h2 className="font-display text-2xl">Sobre el lugar</h2>
          <p className="mt-3 leading-relaxed break-words whitespace-pre-line text-niebla">{c.descripcion}</p>
          <h2 className="mt-8 font-display text-2xl">Información</h2>
          <dl className="mt-3 divide-y divide-grafito border-y border-grafito">
            {[["Dirección", `${c.direccion}, ${c.ciudad}`], ["Horario", c.horario], ["Ingreso", "Solo mayores de 18 años"]].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex gap-4 py-3">
                <dt className="w-24 shrink-0 text-niebla">{k}</dt>
                <dd className="min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {c.direccion && <MapaNegocio nombre={c.nombre} lugar={[c.direccion, c.ciudad, c.ciudad !== "Bogotá" && c.departamento, "Colombia"].filter(Boolean).join(", ")} />}
        </div>
        <EnlacesNegocio titulo="Enlaces del lugar" negocio={c} />
      </div>
      <p className="mt-12 text-sm text-niebla">
        Directorio VIP publica este anuncio, pero no administra el lugar. ¿Algo no está bien? <Link href="/ayuda#reportes" className="text-champagne hover:underline">Repórtalo</Link>.
      </p>
    </div>
  );
}
