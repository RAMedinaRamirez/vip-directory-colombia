import { empresa } from "@/data/empresa";
import { CREDITOS_REFERIDO, CUPOS_FUNDADORAS, textoTramos } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";

export const metadata = { title: "Ayuda y soporte" };

const preguntas = [
  ["¿Qué es VIP Directory Colombia?", "Un directorio publicitario independiente donde personas adultas verificadas publican su perfil. No somos agencia: no contratamos personas, no gestionamos citas y no intermediamos pagos por servicios personales."],
  ["¿Cómo verifican la edad y la identidad?", "Nuestro equipo revisa a mano las dos caras de tu documento y una foto de tu rostro sosteniéndolo, y comprueba que tengas 18 años o más. Ningún perfil se publica sin esa revisión. Más adelante usaremos un proveedor especializado de verificación."],
  ["¿Mis datos personales son públicos?", "No. Nombre legal, documento, dirección y datos de contacto privados nunca aparecen en el perfil. Solo se muestra lo que tú autorizas."],
  ["¿Cuánto cuesta publicar?", "Publicar es gratis. Si quieres más visibilidad, al ingresar a «Mi perfil» ves los precios de Premium, VIP y estados en pesos colombianos. Se pagan con el saldo de tu cuenta."],
  ["¿Qué es la oferta Fundadoras?", `Las primeras ${CUPOS_FUNDADORAS} perfiles verificadas reciben saldo de regalo en su cuenta y el distintivo Fundadora. El premio baja a medida que se llenan los cupos, según el orden de aprobación: ${textoTramos(formatoCOP)}. El saldo se usa desde «Mi perfil» para pagar Premium, VIP, portada o estados. Además, cada perfil publicado tiene un enlace de referido: por cada persona que se registre con él y sea verificada, suma ${formatoCOP(CREDITOS_REFERIDO)} a su saldo.`],
  ["¿Qué es el saldo y qué son los estados?", "El saldo de tu cuenta, en pesos colombianos, sirve para pagar la publicidad de tu perfil: Premium, VIP, portada y estados. Puedes recargarlo desde «Mi perfil». Solo se usa para publicidad: no se retira ni se transfiere. El dinero de las recargas no es reembolsable, salvo el retracto de 5 días hábiles si no lo has usado. Los estados son los círculos de la parte de arriba de la portada: tu foto aparece ahí durante el tiempo que elijas y al tocarla se abre tu perfil."],
];

export default function Ayuda() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-12">
      <h1 className="font-display text-5xl">Ayuda y soporte</h1>
      <div className="mt-10 divide-y divide-grafito border-y border-grafito">
        {preguntas.map(([p, r]) => (
          <details key={p} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl">
              {p}<span className="text-champagne transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-niebla">{r}</p>
          </details>
        ))}
      </div>
      <section id="reportes" className="mt-12">
        <h2 className="font-display text-3xl">Reportar contenido</h2>
        <p className="mt-3 leading-relaxed text-niebla">Cada perfil tiene un botón para reportar. Los reportes por posible minoría de edad o contenido publicado sin consentimiento ocultan el perfil de inmediato mientras lo revisamos.</p>
      </section>
      <section id="eliminacion" className="mt-10">
        <h2 className="font-display text-3xl">Solicitar eliminación</h2>
        <p className="mt-3 leading-relaxed text-niebla">Puedes pedir cambios, pausar o pedir la eliminación definitiva de tu perfil y tus datos escribiendo a{" "}
          <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a> desde el correo con el que te registraste. También atendemos solicitudes de terceros cuyo contenido aparezca sin autorización.</p>
      </section>
    </div>
  );
}
