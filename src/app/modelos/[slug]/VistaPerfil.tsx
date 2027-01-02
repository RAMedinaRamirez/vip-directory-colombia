import Link from "next/link";
import FotoMarcador from "@/components/FotoMarcador";
import { InsigniaFundadora, InsigniaPlan, InsigniaVerificado } from "@/components/Insignias";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import { perfiles, type Perfil } from "@/data/perfiles";
import { slugify } from "@/lib/slug";
import { caracteristicas, clavesCaracteristicas, medidas } from "@/data/catalogo";
import Galeria from "./Galeria";
import Contacto from "./Contacto";
import Reportar from "./Reportar";
import Resenas from "./Resenas";
import type { IngresoGoogle } from "./RegistroCliente";
import { Estrellas } from "@/components/Estrellas";
import { resumen, type ResenaPublica } from "@/data/resenas";

/** Vista del perfil público (la usa la página de Next y la vista previa). */
export default function VistaPerfil({ p, otros = perfiles, resenas, alias = null, google }: { p: Perfil; otros?: Perfil[]; /** null o ausente: la modelo no recibe reseñas. */ resenas?: ResenaPublica[] | null; /** Alias del cliente registrado que visita el perfil. */ alias?: string | null; /** Ingreso con Google para clientes: si está activo y cómo volvió. */ google?: IngresoGoogle }) {
  const nota = resumen(resenas ?? []);

  const datos: Array<[string, string]> = [
    ["Edad", `${p.edad} años`],
    ["Ciudad", `${p.ciudad}, ${p.departamento}`],
    ["Nacionalidad", p.nacionalidad],
    ["Estatura", p.estatura ? `${(p.estatura / 100).toFixed(2).replace(".", ",")} m` : ""],
    ["Peso", p.peso ? `${p.peso} kg` : ""],
    ...(Object.keys(medidas) as Array<keyof typeof medidas>).map((k) => [medidas[k], p.medidas?.[k] ?? ""]),
    ...clavesCaracteristicas.map((k) => [caracteristicas[k].etiqueta, p.atributos[k] ?? (k === "colorCabello" ? p.cabello : k === "ojos" ? p.ojos : "")]),
    ["Idiomas", p.idiomas.join(", ")],
    ["Características", p.caracteristicas ?? ""],
  ].filter(([, v]) => v) as Array<[string, string]>;
  const similares = otros.filter((o) => o.slug !== p.slug && (o.ciudad === p.ciudad || o.plan === p.plan)).slice(0, 4);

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
            <FotoMarcador src={p.foto} mini={p.fotoMini} marcada={p.fotoMarcada} prioridad tono={p.tono} nombre={p.nombre} className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]" />
            <div className="absolute top-4 left-4 flex gap-2">
              <InsigniaPlan plan={p.plan} />
              <InsigniaFundadora fundadora={p.fundadora} />
              <InsigniaVerificado verificado={p.verificado} />
            </div>
          </div>
          <Galeria perfil={p} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-24 lg:h-fit">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">{p.nombre}</h1>
          <p className="mt-3 text-lg text-niebla">{p.categoria} · {p.edad} años · {p.ciudad}</p>
          {resenas && (
            <a href="#resenas" className="mt-3 inline-flex items-center gap-2 text-sm text-niebla hover:text-champagne">
              {nota.total > 0 ? <><Estrellas valor={nota.promedio} /> {nota.texto} · {nota.total} {nota.total === 1 ? "reseña" : "reseñas"}</> : "Escribe la primera reseña"}
            </a>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <InsigniaPlan plan={p.plan} />
            <InsigniaFundadora fundadora={p.fundadora} grande />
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

          {p.servicios.length > 0 && (
            <div className="mt-8">
              <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Servicios</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {p.servicios.map((x) => (
                  <li key={x} className="rounded-full border border-grafito px-3 py-1 text-sm">{x}</li>
                ))}
              </ul>
            </div>
          )}

          <Contacto perfil={p} />

          {p.verificado && (
            <p className="mt-6 flex gap-3 rounded-xl border border-champagne/25 bg-champagne/5 p-4 text-sm leading-relaxed text-niebla">
              <span className="text-champagne">✓</span>
              Identidad y mayoría de edad revisadas por nuestro equipo con documento y foto antes de publicar. Los documentos y datos
              legales son privados y nunca se muestran.
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-niebla/80">
            VIP Directory Colombia es un directorio publicitario. No gestionamos citas ni pagos entre usuarios y anunciantes.
          </p>
          <Reportar nombre={p.nombre} slug={p.slug} />
        </div>
      </div>

      {resenas && <Resenas slug={p.slug} nombre={p.nombre} lista={resenas} aliasInicial={alias} google={google} />}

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
