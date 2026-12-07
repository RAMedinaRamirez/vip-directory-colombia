export const metadata = { title: "Ayuda y soporte" };

const preguntas = [
  ["¿Qué es VIP Directory Colombia?", "Un directorio publicitario independiente donde personas adultas verificadas publican su perfil. No somos agencia: no contratamos personas, no gestionamos citas y no intermediamos pagos por servicios personales."],
  ["¿Cómo verifican la edad y la identidad?", "Con un proveedor especializado que compara el documento con una verificación facial y prueba de vida. Ningún perfil se publica sin esa verificación."],
  ["¿Mis datos personales son públicos?", "No. Nombre legal, documento, dirección y datos de contacto privados nunca aparecen en el perfil. Solo se muestra lo que tú autorizas."],
  ["¿Cuánto cuesta publicar?", "El perfil básico es gratuito. Los planes Premium y VIP dan más visibilidad y se pagan en pesos colombianos por transferencia Bre-B desde la app de tu banco o billetera. Subes el comprobante y activamos el plan cuando confirmamos el pago."],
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
        <p className="mt-3 leading-relaxed text-niebla">Cada perfil tiene un botón para reportar. Los reportes por posible minoría de edad o contenido publicado sin consentimiento ocultan el perfil de inmediato mientras moderación revisa.</p>
      </section>
      <section id="eliminacion" className="mt-10">
        <h2 className="font-display text-3xl">Solicitar eliminación</h2>
        <p className="mt-3 leading-relaxed text-niebla">Puedes pausar, desactivar o pedir la eliminación definitiva de tu perfil y tus datos desde tu panel, o escribiendo a soporte. También atendemos solicitudes de terceros cuyo contenido aparezca sin autorización.</p>
      </section>
    </div>
  );
}
