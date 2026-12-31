import Link from "next/link";
import BuscadorRapido from "@/components/BuscadorRapido";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import Estados from "@/components/Estados";
import TarjetaResena from "@/components/TarjetaResena";
import type { ResenaConPerfil } from "@/data/resenas";
import CuentaCupos from "@/components/CuentaCupos";
import { CREDITOS_FUNDADORA, CUPOS_FUNDADORAS } from "@/data/fundadoras";
import { perfiles as ejemplos, ordenar, type Perfil } from "@/data/perfiles";
import { ciudadesPrincipales } from "@/data/colombia";
import { formatoCOP, slugify } from "@/lib/slug";

function Seccion({ titulo, enlace, children }: { titulo: string; enlace?: { href: string; texto: string }; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-14">
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-grafito pb-4">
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
export default function VistaInicio({ perfiles = ejemplos, resenas = [] }: { perfiles?: Perfil[]; resenas?: ResenaConPerfil[] }) {
  // Los perfiles se ven desde el primer pantallazo: VIP y Premium primero.
  // Primero quienes pagaron portada (o tienen VIP, que la incluye).
  const enPortada = (p: Perfil) => (p.portada || p.plan === "vip" ? 1 : 0);
  const principales = ordenar(perfiles, "destacados").sort((a, b) => enPortada(b) - enPortada(a)).slice(0, 15);
  const mostrados = new Set(principales.map((p) => p.slug));
  const recientes = ordenar(perfiles, "recientes").filter((p) => !mostrados.has(p.slug)).slice(0, 5);
  const conEstado = ordenar(perfiles.filter((p) => p.estado), "destacados");

  return (
    <>
      <section className="border-b border-grafito bg-[radial-gradient(60%_120%_at_85%_0%,rgba(203,182,138,.10),transparent_60%)]">
        <div className="mx-auto max-w-7xl px-5 pt-4 pb-4">
          <Estados perfiles={conEstado} />
          <div className="mt-4 grid gap-3 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-8">
            <div>
              <h1 className="font-display text-2xl leading-tight sm:text-3xl">
                Perfiles <em className="text-champagne-claro">verificados</em> en Colombia
              </h1>
              <p className="mt-0.5 text-sm text-niebla">Mayores de 18 años, con identidad revisada a mano.</p>
              <CuentaCupos className="mt-2 max-w-md" />
            </div>
            <BuscadorRapido compacto />
          </div>
        </div>
      </section>

      {perfiles.length === 0 ? (
        <Seccion titulo="Perfiles">
          <div className="rounded-2xl border border-dashed border-grafito p-12 text-center">
            <p className="font-display text-2xl">Muy pronto, los primeros perfiles</p>
            <p className="mx-auto mt-2 max-w-lg text-niebla">
              Estamos revisando los primeros registros. Cada perfil se publica solo después de comprobar la mayoría de edad y la identidad.
            </p>
            <Link href="/publica-gratis" className="boton mt-6">Publicar y ganar hasta {formatoCOP(CREDITOS_FUNDADORA)}</Link>
          </div>
        </Seccion>
      ) : (
        <section className="mx-auto max-w-7xl px-5 pt-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
            {principales.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
          </div>
          <div className="mt-6 flex justify-center">
            <Link href="/buscar" className="boton-linea">Ver todo el directorio</Link>
          </div>
        </section>
      )}

      {recientes.length > 0 && (
        <Seccion titulo="Perfiles recientes" enlace={{ href: "/buscar?orden=recientes", texto: "Más recientes" }}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {recientes.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
          </div>
        </Seccion>
      )}

      {resenas.length > 0 && (
        <Seccion titulo="Reseñas de clientes" enlace={{ href: "/resenas", texto: "Ver todas" }}>
          <ul className="grid gap-4 md:grid-cols-3">
            {resenas.map((r) => <TarjetaResena key={r.id} resena={r} perfil={r} />)}
          </ul>
        </Seccion>
      )}

      <section id="ciudades" className="mx-auto max-w-7xl px-5 pt-14">
        <div className="mb-8 border-b border-grafito pb-4">
          <h2 className="font-display text-3xl sm:text-4xl">Ciudades</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ciudadesPrincipales.map((c) => {
            const n = perfiles.filter((p) => p.ciudad === c).length;
            return (
              <Link
                key={c}
                href={c === "Bogotá" ? "/bogota" : `/colombia/${slugify(c)}`}
                className="group flex flex-col gap-1 rounded-xl border border-grafito bg-carbon px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 transition hover:border-champagne/60"
              >
                <span className="font-display text-xl group-hover:text-champagne-claro">{c}</span>
                <span className="font-label text-xs tracking-wider text-niebla">{n} {n === 1 ? "perfil" : "perfiles"}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-14">
        <div className="grid gap-8 overflow-hidden rounded-2xl border border-champagne/30 bg-gradient-to-br from-carbon to-onix p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-4xl leading-tight text-balance">¿Eres mayor de edad y quieres publicar tu perfil?</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-niebla">
              Regístrate gratis, verifica tu identidad y decide qué mostrar. Tus datos personales y documentos nunca se publican.
              Puedes pausar o eliminar tu perfil cuando quieras. Las primeras {CUPOS_FUNDADORAS} verificadas reciben hasta {formatoCOP(CREDITOS_FUNDADORA)} de
              saldo en su cuenta para Premium, VIP, portada y estados.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
            <Link href="/publica-gratis" className="boton">Ganar hasta {formatoCOP(CREDITOS_FUNDADORA)} de saldo</Link>
            <Link href="/planes" className="boton-linea">Ver planes en COP</Link>
          </div>
        </div>
      </section>
    </>
  );
}
