import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CREDITOS_FUNDADORA, CUPOS_FUNDADORAS, DIAS_PREMIUM_REFERIDO } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";

const CREDITOS = formatoCOP(CREDITOS_FUNDADORA);
import { cuposFundadoras } from "@/lib/servidor/fundadoras";
import GuardarReferido from "./GuardarReferido";

export const metadata = {
  title: `Publica tu perfil gratis y gana ${CREDITOS} en créditos`,
  description: `Las primeras ${CUPOS_FUNDADORAS} perfiles verificadas reciben ${CREDITOS} en créditos publicitarios y el distintivo Fundadora. Directorio independiente, solo mayores de 18 años en Colombia.`,
  alternates: { canonical: "/publica-gratis" },
};

const beneficios = [
  [`${CREDITOS} en créditos`, "Saldo publicitario para activar Premium, VIP o estados en la portada desde «Mi perfil», sin pagar nada."],
  ["Estados en la portada", "Tu foto en los círculos de arriba de la página de inicio, donde todos la ven primero. Desde $10.000 en créditos por 24 horas."],
  ["Distintivo Fundadora", "Una marca permanente en tu perfil que muestra que estuviste desde el comienzo."],
  ["Perfil verificado", "Revisamos tu identidad y tu edad a mano. Eso da confianza a quien ve tu perfil."],
  ["Tú decides", "Eliges qué mostrar y por qué medios te contactan. Puedes pausar o eliminar tu perfil cuando quieras."],
  ["Sin comisiones", "El contacto es directo contigo. No cobramos comisiones ni intermediamos citas ni pagos."],
  ["Tus datos, privados", "Tu nombre legal, documento y datos personales nunca se publican y se guardan cifrados."],
];

const pasos = [
  ["Crea tu cuenta", "Con tu correo y una contraseña. Te enviamos un código para confirmar el correo."],
  ["Arma tu perfil", "Nombre artístico, ciudad, descripción y tus fotos. Desde el celular en pocos minutos."],
  ["Verifica tu identidad", "Las dos caras de tu documento y una foto tuya sosteniéndolo. Esto nunca se publica."],
  ["Publicamos", "Revisamos tu registro y te avisamos por correo cuando tu perfil esté en línea."],
];

async function Cupos() {
  await connection();
  let quedan: number | null = null;
  try {
    quedan = await cuposFundadoras();
  } catch {
    quedan = null;
  }
  if (quedan === null) return null;
  if (quedan === 0) {
    return <p className="mt-8 font-label text-sm tracking-widest text-niebla uppercase">Los cupos Fundadoras se agotaron. Publicar sigue siendo gratis.</p>;
  }
  const usados = CUPOS_FUNDADORAS - quedan;
  return (
    <div className="mt-8 max-w-md">
      <div className="flex items-baseline justify-between font-label text-sm tracking-widest uppercase">
        <span className="text-champagne">Quedan {quedan} de {CUPOS_FUNDADORAS} cupos</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-grafito" role="progressbar" aria-valuemin={0} aria-valuemax={CUPOS_FUNDADORAS} aria-valuenow={usados} aria-label="Cupos Fundadoras usados">
        <div className="h-full rounded-full bg-champagne" style={{ width: `${Math.max(2, (usados / CUPOS_FUNDADORAS) * 100)}%` }} />
      </div>
    </div>
  );
}

export default function PublicaGratis() {
  return (
    <div>
      <GuardarReferido />
      <section className="mx-auto max-w-7xl px-5 pt-16 sm:pt-24">
        <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Oferta Fundadoras · cupos limitados</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] text-balance sm:text-7xl">
          Publica gratis y gana <span className="text-champagne">{CREDITOS}</span> en créditos
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-niebla">
          Las primeras {CUPOS_FUNDADORAS} perfiles verificadas reciben {CREDITOS} en créditos publicitarios y el distintivo Fundadora. Con ellos activas
          Premium, VIP o estados en la portada. Solo para personas mayores de 18 años en Colombia.
        </p>
        <Suspense fallback={<div className="mt-8 h-10" />}>
          <Cupos />
        </Suspense>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/registro" className="boton">Publicar mi perfil gratis</Link>
          <Link href="/ingresar" className="boton-linea">Ya tengo cuenta</Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-20">
        <h2 className="border-b border-grafito pb-4 font-display text-3xl sm:text-4xl">Lo que recibes</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {beneficios.map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-grafito bg-carbon p-6">
              <h3 className="font-display text-2xl text-champagne-claro">{t}</h3>
              <p className="mt-2 leading-relaxed text-niebla">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-20">
        <h2 className="border-b border-grafito pb-4 font-display text-3xl sm:text-4xl">Cómo funciona</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map(([t, d], i) => (
            <li key={t} className="rounded-2xl border border-grafito p-6">
              <span className="font-display text-4xl text-champagne">{i + 1}</span>
              <h3 className="mt-3 font-display text-xl">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-niebla">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-20">
        <div className="grid gap-8 rounded-2xl border border-champagne/30 bg-gradient-to-br from-carbon to-onix p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Programa de referidos</p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-balance">Invita y suma Premium</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-niebla">
              Cuando tu perfil esté publicado, en «Mi perfil» encontrarás tu enlace personal. Por cada persona que se registre con tu enlace
              y sea verificada, sumas {DIAS_PREMIUM_REFERIDO} días más de Premium gratis. Se acumulan sin límite.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-niebla">
              Comparte tu enlace solo con personas mayores de edad que ya se anuncian por su cuenta. El premio es tiempo de Premium, nunca dinero.
            </p>
          </div>
          <div className="lg:justify-self-end">
            <Link href="/registro" className="boton">Empezar ahora</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pt-20">
        <h2 className="font-display text-3xl">Antes de registrarte</h2>
        <ul className="mt-5 space-y-3 leading-relaxed text-niebla">
          <li>Debes tener 18 años o más y un documento de identidad vigente (cédula, cédula de extranjería, PPT o pasaporte).</li>
          <li>VIP Directory Colombia es un directorio publicitario independiente. No somos agencia, no ofrecemos empleo, no contratamos personas, no gestionamos citas y no intermediamos pagos por servicios personales.</li>
          <li>Publicar es voluntario. Puedes pedir que retiremos o eliminemos tu perfil y tus datos cuando quieras.</li>
          <li>
            Los créditos son saldo publicitario: no son dinero, no se retiran ni se transfieren y solo pagan la visibilidad de tu perfil. Cuando se
            acaben, tu perfil sigue publicado gratis. Consulta los{" "}
            <Link href="/terminos" className="text-champagne hover:underline">términos</Link> y la{" "}
            <Link href="/privacidad" className="text-champagne hover:underline">política de privacidad</Link>.
          </li>
        </ul>
      </section>
    </div>
  );
}
