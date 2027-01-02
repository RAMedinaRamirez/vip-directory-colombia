import Link from "next/link";
import { empresa } from "@/data/empresa";
import { VERSION_TERMINOS, VIGENCIA_LEGAL } from "@/data/legal";

export const metadata = { title: "Términos y condiciones" };

function Correo() {
  return <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a>;
}
const F = ({ children }: { children: React.ReactNode }) => <strong className="text-marfil">{children}</strong>;

/** Cada sección: título y párrafos. Al cambiar el texto, subir VERSION_TERMINOS en src/data/legal.ts. */
const secciones: [string, React.ReactNode[]][] = [
  ["Qué es el servicio", ["VIP Directory Colombia es un directorio publicitario independiente. No es una agencia: no contrata personas, no gestiona citas, no intermedia pagos por servicios personales y no controla las actividades privadas de quienes publican."]],
  ["Solo mayores de edad", ["Para publicar o visitar el sitio debes tener 18 años o más. Todo perfil se revisa con documento y fotografía antes de publicarse. Cualquier indicio de una persona menor de edad provoca el retiro inmediato del perfil y, si corresponde, el aviso a las autoridades."]],
  ["Contenido permitido", ["Solo puedes publicar fotos y videos tuyos, hechos con tu consentimiento, sin terceras personas identificables y sin datos privados. Está prohibido el contenido sexual explícito, la oferta de actividades ilegales y cualquier contenido que involucre a menores o personas que no consintieron."]],
  ["Revisión y retiro", ["Podemos rechazar, ocultar o retirar perfiles que incumplan estos términos o que reciban reportes graves mientras los revisamos."]],
  ["Reseñas de clientes", ["Las reseñas son opiniones de quienes las escriben, no nuestras. Las leemos antes de publicarlas, pero no comprobamos si la persona contactó a la modelo. No publicamos insultos, amenazas, datos personales, nombres reales, contenido sexual explícito ni textos pagados o falsos. Cada modelo puede desactivar las reseñas de su perfil, y cualquier persona puede pedir que retiremos una."]],
  ["Tu perfil es tuyo", ["Puedes pedir cambios, pausar o eliminar tu perfil y tus datos en cualquier momento escribiendo a soporte."]],
  ["Publicar es gratis; la publicidad es opcional", ["Publicar un perfil verificado no cuesta nada y seguirá publicado gratis aunque no compres nada. Cobramos solo la publicidad opcional de tu perfil: Premium, VIP, portada y estados. Los precios están en pesos colombianos en «Mi perfil» y los ves antes de pagar. No cobramos comisiones ni intermediamos pagos entre modelos y clientes."]],
  ["Saldo de tu cuenta (créditos)", [
    "8.1. El saldo de tu cuenta, que en «Mi perfil» también llamamos créditos, está expresado en pesos colombianos y solo sirve para pagar la publicidad de tu perfil dentro de VIP Directory Colombia.",
    "8.2. El saldo no es dinero ni un depósito: es un pago anticipado por publicidad. No se puede retirar, cambiar por efectivo, transferir a otra cuenta ni usar fuera del sitio.",
    "8.3. Cuando activas un servicio, su valor se descuenta de tu saldo y el servicio empieza de inmediato, por el tiempo que elegiste.",
    <>8.4. <F>El dinero que pagas para recargar saldo no es reembolsable</F>, salvo en los casos de la sección 9 y en los demás que la ley colombiana exija.</>,
  ]],
  ["Retracto y casos en que sí devolvemos", [
    <>9.1. <F>Retracto.</F> Puedes retractarte de una recarga dentro de los cinco (5) días hábiles siguientes a la fecha en que la hiciste, siempre que no hayas usado ese saldo. Escríbenos a <Correo /> desde el correo de tu cuenta. Te devolvemos el valor completo, sin descuentos, por el mismo medio con que pagaste, en un plazo máximo de 30 días calendario.</>,
    <>9.2. <F>Saldo ya usado.</F> No hay retracto sobre el saldo que ya usaste, porque al activar un servicio su prestación comienza con tu acuerdo (Ley 1480 de 2011, art. 47, numeral 1). Si usaste solo una parte de la recarga, el retracto aplica a la parte que no usaste.</>,
    <>9.3. <F>Servicio no prestado.</F> Si por una falla nuestra no prestamos un servicio que pagaste, en todo o en parte, te devolvemos a tu saldo el valor del tiempo no prestado o, si lo prefieres, el dinero.</>,
    <>9.4. <F>Retiro por incumplimiento.</F> Si retiramos tu perfil porque incumpliste estos términos, el tiempo de los servicios ya activados no se devuelve.</>,
    <>9.5. <F>Cierre voluntario.</F> Si eliminas tu cuenta, el saldo que no hayas usado se pierde, salvo lo dicho en 9.1. Antes de eliminarla te avisamos cuánto saldo te queda.</>,
    <>9.6. <F>Reversión del pago.</F> Nada de esto limita tu derecho a pedir la reversión del pago ante tu banco o la entidad emisora de tu medio de pago en los casos del artículo 51 de la Ley 1480 de 2011, ni los demás derechos que te da la ley.</>,
  ]],
  ["Saldo de regalo (Fundadoras y referidos)", [
    "10.1. El saldo de regalo de la oferta Fundadoras y el que sumas por referidos es gratis, no tiene valor en dinero, no se devuelve en dinero en ningún caso y no se transfiere.",
    "10.2. Los cupos de Fundadoras se asignan según el orden de aprobación de los perfiles, hasta completar los 300 cupos y los montos publicados en el sitio. Cuando se llenen, la oferta termina.",
    "10.3. Cuando actives un servicio, usamos primero tu saldo de regalo y después tu saldo recargado.",
    "10.4. Podemos anular el saldo de regalo obtenido con datos falsos, cuentas duplicadas o referidos que no sean personas reales y verificadas.",
  ]],
  ["Mapas y direcciones de Google", [<>Los mapas y las sugerencias de direcciones son de Google Maps. Al usarlos aceptas también los <a className="text-champagne" href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">Términos de Google Maps</a>.</>]],
  ["Cambios a estos términos", ["Si cambiamos estos términos, publicamos la nueva versión con su fecha en esta página. Los cambios no afectan los servicios que ya pagaste ni el saldo que ya tienes."]],
  ["Ley aplicable y quejas", [<>Estos términos se rigen por la ley colombiana. Puedes presentar quejas o reclamos a <Correo /> y, si no quedas conforme, ante la Superintendencia de Industria y Comercio.</>]],
];

export default function Pagina() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-12">
      <h1 className="font-display text-5xl">Términos y condiciones</h1>
      <p className="mt-4 text-sm text-niebla">Versión {VERSION_TERMINOS} · Vigente desde el {VIGENCIA_LEGAL}</p>
      <p className="mt-4 leading-relaxed text-niebla">
        Responsable: {empresa.nombre}{empresa.nit ? `, NIT ${empresa.nit}` : ""}, con domicilio en {empresa.ciudad}. Correo: <Correo />.
      </p>
      <ol className="mt-8 space-y-6">
        {secciones.map(([t, parrafos], i) => (
          <li key={t}>
            <h2 className="font-display text-2xl">{i + 1}. {t}</h2>
            {parrafos.map((p, j) => <p key={j} className="mt-2 leading-relaxed text-niebla">{p}</p>)}
          </li>
        ))}
      </ol>
      <p className="mt-8 leading-relaxed text-niebla">
        El tratamiento de datos se rige por la <Link href="/privacidad" className="text-champagne">Política de privacidad</Link> y la{" "}
        <Link href="/cookies" className="text-champagne">Política de cookies</Link>. Contacto: <Correo />.
      </p>
      {/* Pendiente: revisión de un abogado en Colombia. */}
    </div>
  );
}
