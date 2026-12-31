import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CREDITOS_FUNDADORA, CREDITOS_REFERIDO, CUPOS_FUNDADORAS, TRAMOS_FUNDADORAS } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";
import { productosDe } from "@/data/creditos";

const productosEstado = productosDe("estado");
import { promocionActual } from "@/lib/servidor/fundadoras";
import { BarraTramos } from "@/components/CuentaCupos";

const CREDITOS = `hasta ${formatoCOP(CREDITOS_FUNDADORA)}`;
import GuardarReferido from "./GuardarReferido";

export const metadata = {
  title: `Publica tu perfil gratis y recibe ${CREDITOS} de saldo`,
  description: `Las primeras ${CUPOS_FUNDADORAS} perfiles verificadas reciben ${CREDITOS} de saldo para publicidad y el distintivo Fundadora. Directorio independiente, solo mayores de 18 años en Colombia.`,
  alternates: { canonical: "/publica-gratis" },
};

const beneficios = [
  [`Hasta ${formatoCOP(CREDITOS_FUNDADORA)} de saldo`, "Saldo de regalo en tu cuenta para activar Premium, VIP, portada o estados desde «Mi perfil», sin pagar nada."],
  ["Estados en la portada", `Tu foto en los círculos de arriba de la página de inicio, donde todos la ven primero. Desde ${formatoCOP(productosEstado[0].precio)} por 24 horas.`],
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
  let promo: Awaited<ReturnType<typeof promocionActual>> | null = null;
  try {
    promo = await promocionActual();
  } catch {
    promo = null;
  }
  if (!promo) return null;
  if (promo.quedan === 0) {
    return <p className="mt-8 font-label text-sm tracking-widest text-niebla uppercase">Los cupos Fundadoras se agotaron. Publicar sigue siendo gratis.</p>;
  }
  return (
    <div className="mt-8 max-w-xl">
      <p className="font-label text-sm tracking-widest text-champagne uppercase">
        Quedan <strong className="text-xl text-champagne-claro tabular-nums">{promo.quedanTramo}</strong> cupos con {formatoCOP(promo.creditos)}
        <span className="text-niebla"> · {promo.quedan} de {promo.total} en total</span>
      </p>
      <div className="mt-3 flex"><BarraTramos usados={promo.usados} /></div>
      <ol className="mt-3 grid grid-cols-3 gap-1 text-center font-label text-xs tracking-wider uppercase">
        {TRAMOS_FUNDADORAS.map((t, i) => {
          const desde = i ? TRAMOS_FUNDADORAS[i - 1].hasta : 0;
          const actual = promo.usados >= desde && promo.usados < t.hasta;
          const agotado = promo.usados >= t.hasta;
          return (
            <li key={t.hasta} className={actual ? "text-champagne-claro" : agotado ? "text-niebla/50 line-through" : "text-niebla"}>
              <span className="block font-display text-lg normal-case">{formatoCOP(t.creditos)}</span>
              Cupos {desde + 1}–{t.hasta}
            </li>
          );
        })}
      </ol>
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
          Publica gratis y recibe <span className="text-champagne">{CREDITOS}</span> de saldo
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-niebla">
          Las primeras {CUPOS_FUNDADORAS} perfiles verificadas reciben saldo de regalo en su cuenta y el distintivo Fundadora. El premio baja a medida que se
          llenan los cupos: entre más pronto publiques, más saldo recibes. Con él activas Premium, VIP, portada o estados. Solo para personas mayores de 18 años en Colombia.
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
            <h2 className="mt-3 font-display text-4xl leading-tight text-balance">Invita y suma saldo</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-niebla">
              Cuando tu perfil esté publicado, en «Mi perfil» encontrarás tu enlace personal. Por cada persona que se registre con tu enlace
              y sea verificada, sumas {formatoCOP(CREDITOS_REFERIDO)} a tu saldo. Se acumula sin límite.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-niebla">
              Comparte tu enlace solo con personas mayores de edad que ya se anuncian por su cuenta. El premio es saldo para publicidad, nunca dinero.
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
            El saldo solo paga la publicidad de tu perfil: no se retira ni se transfiere. Cuando se
            acaben, tu perfil sigue publicado gratis. Consulta los{" "}
            <Link href="/terminos" className="text-champagne hover:underline">términos</Link> y la{" "}
            <Link href="/privacidad" className="text-champagne hover:underline">política de privacidad</Link>.
          </li>
        </ul>
      </section>
    </div>
  );
}
