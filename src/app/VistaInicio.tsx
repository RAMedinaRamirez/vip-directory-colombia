import Link from "next/link";
import BuscadorRapido from "@/components/BuscadorRapido";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import FotoMarcador from "@/components/FotoMarcador";
import { perfiles as ejemplos, ordenar, type Perfil } from "@/data/perfiles";
import { ciudadesPrincipales } from "@/data/colombia";
import { slugify } from "@/lib/slug";

function Seccion({ titulo, enlace, children }: { titulo: string; enlace?: { href: string; texto: string }; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-20">
      <div className="mb-8 flex items-end justify-between gap-4 border-b border-grafito pb-4">
        <h2 className="font-display text-3xl text-balance sm:text-4xl">{titulo}</h2>
        {enlace && (
          <Link href={enlace.href} className="shrink-0 font-label text-sm tracking-widest text-champagne uppercase hover:text-champagne-claro">
            {enlace.texto} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Portada (la usa la página de Next con perfiles reales y la vista previa con ejemplos). */
export default function VistaInicio({ perfiles = ejemplos }: { perfiles?: Perfil[] }) {
  const vip = perfiles.filter((p) => p.plan === "vip");
  const destacados = ordenar(perfiles, "destacados").filter((p) => p.plan === "premium").slice(0, 4);
  const recientes = ordenar(perfiles, "recientes").slice(0, 4);
  const todasVerificadas = perfiles.filter((p) => p.verificado);
  // Con pocos perfiles, "Recientes" ya los muestra; esta sección aparece cuando hay más de 8.
  const verificadas = todasVerificadas.length > 8 ? todasVerificadas.slice(4, 8) : [];
  const portada = (vip.length >= 3 ? vip : ordenar(perfiles, "destacados")).slice(0, 3);

  return (
    <>
      {/* Portada */}
      <section className="relative overflow-hidden border-b border-grafito">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(203,182,138,.14),transparent_60%),radial-gradient(50%_60%_at_10%_90%,rgba(140,115,71,.12),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pt-14 pb-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-20 lg:pb-24">
          <div className="aparecer">
            <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Directorio independiente · Colombia</p>
            <h1 className="mt-5 font-display text-5xl leading-[1.04] text-balance sm:text-6xl lg:text-7xl">
              Perfiles <em className="text-champagne-claro">verificados</em>, presentados con elegancia.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-niebla">
              Explora perfiles de personas adultas independientes en los 32 departamentos y Bogotá. Cada perfil publicado pasó
              verificación de edad e identidad.
            </p>
            <div className="mt-9">
              <BuscadorRapido />
            </div>
          </div>
          <div className="relative hidden h-[560px] lg:block" aria-hidden="true">
            {portada.map((p, i) => (
              <div
                key={p.slug}
                className="absolute w-[52%] overflow-hidden rounded-2xl border border-grafito shadow-2xl shadow-black/60"
                style={{ left: `${[24, 0, 48][i]}%`, top: `${[0, 22, 30][i]}%`, zIndex: [3, 2, 1][i] }}
              >
                <FotoMarcador src={p.foto} tono={p.tono} nombre={p.nombre} className="aspect-[3/4]" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-onix to-transparent p-4 pt-10">
                  <p className="font-display text-xl">{p.nombre}</p>
                  <p className="text-xs text-niebla">{p.ciudad}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative border-t border-grafito/70 bg-carbon/60">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-5 text-center sm:grid-cols-4">
            {[
              ["33", "departamentos y distrito"],
              ["100 %", "perfiles verificados 18+"],
              ["0", "datos privados publicados"],
              ["24 h", "revisión de reportes"],
            ].map(([n, t]) => (
              <div key={t}>
                <dt className="font-display text-2xl text-champagne">{n}</dt>
                <dd className="mt-1 font-label text-xs tracking-widest text-niebla uppercase">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {perfiles.length === 0 && (
        <Seccion titulo="Perfiles">
          <div className="rounded-2xl border border-dashed border-grafito p-12 text-center">
            <p className="font-display text-2xl">Muy pronto, los primeros perfiles</p>
            <p className="mx-auto mt-2 max-w-lg text-niebla">
              Estamos revisando los primeros registros. Cada perfil se publica solo después de comprobar la mayoría de edad y la identidad.
            </p>
            <Link href="/registro" className="boton mt-6">Publicar mi perfil gratis</Link>
          </div>
        </Seccion>
      )}

      {vip.length > 0 && (
        <Seccion titulo="Modelos VIP" enlace={{ href: "/buscar?orden=premium", texto: "Ver todas" }}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-5">
            {vip.map((p) => <TarjetaPerfil key={p.slug} perfil={p} grande />)}
          </div>
        </Seccion>
      )}

      {destacados.length > 0 && (
        <Seccion titulo="Destacadas premium" enlace={{ href: "/buscar?orden=premium", texto: "Premium" }}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {destacados.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
          </div>
        </Seccion>
      )}

      {recientes.length > 0 && (
        <Seccion titulo="Perfiles recientes" enlace={{ href: "/buscar?orden=recientes", texto: "Más recientes" }}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {recientes.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
          </div>
        </Seccion>
      )}

      {verificadas.length > 0 && (
        <Seccion titulo="Verificadas" enlace={{ href: "/buscar?verificadas=1&orden=verificados", texto: "Todas las verificadas" }}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {verificadas.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
          </div>
        </Seccion>
      )}

      <section id="ciudades" className="mx-auto max-w-7xl px-5 pt-20">
        <div className="mb-8 border-b border-grafito pb-4">
          <h2 className="font-display text-3xl sm:text-4xl">Ciudades</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ciudadesPrincipales.map((c) => {
            const n = perfiles.filter((p) => p.ciudad === c).length;
            return (
              <Link
                key={c}
                href={`/colombia/${slugify(c)}`}
                className="group flex flex-col gap-1 rounded-xl border border-grafito bg-carbon px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 transition hover:border-champagne/60"
              >
                <span className="font-display text-xl group-hover:text-champagne-claro">{c}</span>
                <span className="font-label text-xs tracking-wider text-niebla">{n} {n === 1 ? "perfil" : "perfiles"}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-20">
        <div className="grid gap-8 overflow-hidden rounded-2xl border border-champagne/30 bg-gradient-to-br from-carbon to-onix p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-4xl leading-tight text-balance">¿Eres mayor de edad y quieres publicar tu perfil?</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-niebla">
              Regístrate gratis, verifica tu identidad y decide qué mostrar. Tus datos personales y documentos nunca se publican.
              Puedes pausar o eliminar tu perfil cuando quieras. Las primeras 100 verificadas reciben 6 meses de Premium gratis.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
            <Link href="/publica-gratis" className="boton">Ver oferta Fundadoras</Link>
            <Link href="/planes" className="boton-linea">Ver planes en COP</Link>
          </div>
        </div>
      </section>
    </>
  );
}
