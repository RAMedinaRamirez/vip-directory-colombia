import Link from "next/link";
import { notFound } from "next/navigation";
import FotoMarcador from "@/components/FotoMarcador";
import { InsigniaPlan, InsigniaVerificado } from "@/components/Insignias";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import { buscarPerfil, perfiles } from "@/data/perfiles";
import { slugify } from "@/lib/slug";
import Galeria from "./Galeria";
import Contacto from "./Contacto";
import Reportar from "./Reportar";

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

  const datos: Array<[string, string]> = [
    ["Edad", `${p.edad} años`],
    ["Ciudad", `${p.ciudad}, ${p.departamento}`],
    ["Nacionalidad", p.nacionalidad],
    ["Estatura", `${(p.estatura / 100).toFixed(2).replace(".", ",")} m`],
    ["Cabello", p.cabello],
    ["Ojos", p.ojos],
    ["Idiomas", p.idiomas.join(", ")],
  ];
  const similares = perfiles.filter((o) => o.slug !== p.slug && (o.ciudad === p.ciudad || o.plan === p.plan)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8">
      <nav aria-label="Ruta" className="font-label text-xs tracking-widest text-niebla uppercase">
        <Link href="/" className="hover:text-champagne">Inicio</Link> <span className="mx-2">/</span>
        <Link href={`/colombia/${slugify(p.ciudad)}`} className="hover:text-champagne">{p.ciudad}</Link> <span className="mx-2">/</span>
        <span className="text-marfil">{p.nombre}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-2xl border border-grafito">
            <FotoMarcador tono={p.tono} nombre={p.nombre} className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]" />
            <div className="absolute top-4 left-4 flex gap-2">
              <InsigniaPlan plan={p.plan} />
              <InsigniaVerificado verificado={p.verificado} />
            </div>
          </div>
          <Galeria perfil={p} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-24 lg:h-fit">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">{p.nombre}</h1>
          <p className="mt-3 text-lg text-niebla">{p.edad} años · {p.ciudad}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <InsigniaPlan plan={p.plan} />
            {p.verificado ? (
              <InsigniaVerificado verificado grande />
            ) : (
              <span className="rounded-full border border-grafito px-3 py-1 font-label text-xs text-niebla">Verificación en curso</span>
            )}
          </div>

          <p className="mt-7 text-lg leading-relaxed text-marfil/90">{p.descripcion}</p>

          <dl className="mt-8 divide-y divide-grafito border-y border-grafito">
            {datos.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="font-label text-sm tracking-wider text-niebla uppercase">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>

          <Contacto perfil={p} />

          {p.verificado && (
            <p className="mt-6 flex gap-3 rounded-xl border border-champagne/25 bg-champagne/5 p-4 text-sm leading-relaxed text-niebla">
              <span className="text-champagne">✓</span>
              Identidad y mayoría de edad comprobadas por un proveedor de verificación. Los documentos y datos legales son privados y
              nunca se muestran.
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-niebla/80">
            VIP Directory Colombia es un directorio publicitario. No gestionamos citas ni pagos entre usuarios y anunciantes.
          </p>
          <Reportar nombre={p.nombre} />
        </div>
      </div>

      {similares.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 border-b border-grafito pb-4 font-display text-3xl">También te puede interesar</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {similares.map((s) => <TarjetaPerfil key={s.slug} perfil={s} />)}
          </div>
        </section>
      )}
    </div>
  );
}
