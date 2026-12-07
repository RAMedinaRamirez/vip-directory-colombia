import Link from "next/link";
import { empresa } from "@/data/empresa";

export const metadata = { title: "Términos y condiciones" };

const puntos = [
  ["Qué es el servicio", "VIP Directory Colombia es un directorio publicitario independiente. No es una agencia: no contrata personas, no gestiona citas, no intermedia pagos por servicios personales y no controla las actividades privadas de quienes publican."],
  ["Solo mayores de edad", "Para publicar o visitar el sitio debes tener 18 años o más. Todo perfil se revisa con documento y fotografía antes de publicarse. Cualquier indicio de una persona menor de edad provoca el retiro inmediato del perfil y, si corresponde, el aviso a las autoridades."],
  ["Contenido permitido", "Solo puedes publicar fotos y videos tuyos, hechos con tu consentimiento, sin terceras personas identificables y sin datos privados. Está prohibido el contenido sexual explícito, la oferta de actividades ilegales y cualquier contenido que involucre a menores o personas que no consintieron."],
  ["Revisión y retiro", "Podemos rechazar, ocultar o retirar perfiles que incumplan estos términos o que reciban reportes graves mientras los revisamos."],
  ["Tu perfil es tuyo", "Puedes pedir cambios, pausar o eliminar tu perfil y tus datos en cualquier momento escribiendo a soporte."],
  ["Versión de prueba", "El servicio está en prueba. Durante este periodo publicar es gratis y algunas funciones, como los planes pagos, no están activas."],
];

export default function Pagina() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-12">
      <h1 className="font-display text-5xl">Términos y condiciones</h1>
      <p className="mt-4 text-sm text-niebla">Versión v1.0 · Diciembre de 2026</p>
      <ol className="mt-8 space-y-6">
        {puntos.map(([t, d], i) => (
          <li key={t}>
            <h2 className="font-display text-2xl">{i + 1}. {t}</h2>
            <p className="mt-2 leading-relaxed text-niebla">{d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 leading-relaxed text-niebla">
        El tratamiento de datos se rige por la <Link href="/privacidad" className="text-champagne">Política de privacidad</Link>. Contacto:{" "}
        <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a>.
      </p>
      <p className="mt-10 rounded-xl border border-champagne/30 bg-champagne/5 p-4 text-sm text-niebla">
        Borrador para la versión de prueba. Debe revisarlo un abogado en Colombia antes del lanzamiento definitivo.
      </p>
    </div>
  );
}
