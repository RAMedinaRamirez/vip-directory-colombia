import Link from "next/link";
import { empresa } from "@/data/empresa";
import { VERSION_COOKIES, VIGENCIA_COOKIES } from "@/data/legal";

export const metadata = { title: "Política de cookies" };

/** Todo lo que el sitio guarda en el navegador. Actualizar si se agrega una cookie o una clave de localStorage. */
const usadas = [
  ["vipdc-mayor-de-edad", "Almacenamiento local del navegador", "Recordar que confirmaste tener 18 años o más, con la fecha en que lo hiciste", "Hasta que borres los datos del sitio en tu navegador"],
  ["vip_cuenta", "Cookie de sesión de la cuenta", "Mantener tu sesión iniciada en «Mi perfil»", "30 días desde que ingresas, o hasta que cierres sesión"],
  ["vip_cliente", "Cookie de sesión del cliente", "Recordar que te registraste con tu alias para escribir reseñas", "90 días desde que te registras, o hasta que elijas «Salir»"],
  ["vip_google", "Cookie temporal del ingreso con Google", "Si eliges «Continuar con Google», comprobar que la respuesta de Google es para ti y volver al perfil donde estabas. Va cifrada", "10 minutos, o hasta que termines el registro"],
  ["vip-referido", "Almacenamiento local del navegador", "Si llegas con un enlace de referido, recordar qué perfil te invitó para sumarle su saldo de regalo", "Lo tenemos en cuenta 30 días; queda guardado hasta que borres los datos del sitio"],
  ["vip_admin", "Cookie de sesión del equipo", "Mantener la sesión del equipo que administra el sitio. No se crea a visitantes ni a modelos", "8 horas, o hasta cerrar sesión"],
];

function S({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">{t}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-niebla">{children}</div>
    </section>
  );
}

export default function Pagina() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-12">
      <h1 className="font-display text-5xl">Política de cookies</h1>
      <p className="mt-4 text-sm text-niebla">Versión {VERSION_COOKIES} · Vigente desde el {VIGENCIA_COOKIES}</p>
      <S t="Qué son">
        <p>Las cookies y el almacenamiento local son pequeños datos que un sitio guarda en tu navegador para recordar algo entre una visita y otra.</p>
      </S>
      <S t="Qué usamos">
        <p>Solo lo necesario para que el sitio y su programa de referidos funcionen:</p>
        <ul className="divide-y divide-grafito rounded-2xl border border-grafito bg-carbon">
          {usadas.map(([nombre, que, para, dura]) => (
            <li key={nombre} className="p-5">
              <h3 className="font-label break-words text-champagne">{nombre}</h3>
              <dl className="mt-2 space-y-1 text-sm">
                {[["Qué es", que], ["Para qué", para], ["Cuánto dura", dura]].map(([k, v]) => (
                  <div key={k} className="sm:flex sm:gap-3">
                    <dt className="shrink-0 text-marfil sm:w-28">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </S>
      <S t="Qué no usamos">
        <p>No usamos cookies de analítica, publicidad ni redes sociales, y no compartimos datos de navegación con terceros, salvo con Google si decides abrir un mapa o continuar con tu cuenta de Google. Si algún día las usamos, te pediremos permiso antes de activarlas y podrás rechazarlas con la misma facilidad con que las aceptas.</p>
      </S>
      <S t="Mapas de Google">
        <p>Las páginas de los negocios pueden mostrar un mapa de Google. No se carga solo: aparece cuando pulsas «Ver el mapa aquí». Desde ese momento Google recibe datos de tu navegador, como la dirección IP, y puede usar sus propias cookies según su política de privacidad.</p>
      </S>
      <S t="Continuar con Google">
        <p>Los clientes que escriben reseñas pueden confirmar su correo con su cuenta de Google. Es opcional y nada de Google se carga antes de pulsar «Continuar con Google». Al pulsarlo pasas a una página de Google, que usa sus propias cookies según su política de privacidad.</p>
      </S>
      <S t="Pagos">
        <p>Las recargas de saldo se hacen por transferencia Bre-B desde la aplicación de tu banco o billetera. No usamos una pasarela de pagos en el sitio, así que recargar no agrega cookies en tu navegador.</p>
      </S>
      <S t="Cómo borrarlas">
        <p>Puedes borrar las cookies y los datos del sitio desde la configuración de tu navegador. Si lo haces, el sitio te volverá a preguntar tu edad y tendrás que iniciar sesión otra vez.</p>
      </S>
      <S t="Contacto">
        <p>
          Para preguntas sobre esta política escribe a <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a>. Más detalles sobre tus datos en la{" "}
          <Link href="/privacidad" className="text-champagne">Política de privacidad</Link>.
        </p>
      </S>
      {/* Pendiente: revisión de un abogado en Colombia. */}
    </div>
  );
}
