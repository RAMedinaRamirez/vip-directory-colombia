import Link from "next/link";
import { empresa } from "@/data/empresa";
import { VERSION_PRIVACIDAD, VIGENCIA_DATOS } from "@/data/legal";

export const metadata = { title: "Política de privacidad" };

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
      <h1 className="font-display text-5xl">Política de tratamiento de datos personales</h1>
      <p className="mt-4 text-sm text-niebla">Versión {VERSION_PRIVACIDAD} · Vigente desde el {VIGENCIA_DATOS}</p>

      <S t="1. Responsable">
        <p>
          {empresa.nombre}{empresa.nit ? `, NIT ${empresa.nit}` : ""}, con domicilio en {empresa.ciudad}. Correo para asuntos de datos personales:{" "}
          <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a>.
        </p>
      </S>
      <S t="2. Qué datos tratamos">
        <p>De las personas que publican un perfil: nombres y apellidos, fecha de nacimiento, documento de identidad, teléfono, WhatsApp, correo, país de nacimiento, ciudad y departamento de residencia, y los datos y fotografías o videos que decidan publicar.</p>
        <p>
          <strong className="text-marfil">Datos sensibles:</strong> imágenes del documento de identidad y una fotografía del rostro, que usamos solo para comprobar la identidad y la mayoría de edad.
          Entregarlos es facultativo, pero sin ellos no podemos publicar el perfil, porque está prohibido publicar perfiles de menores de edad.
        </p>
        <p>De los clientes que se registran para escribir reseñas: el alias, la calificación y el texto, que se publican si los aprobamos, y el correo y la dirección IP, que nunca se publican. Para confirmar que el correo es suyo enviamos un código o, si el cliente lo elige, usamos su cuenta de Google. El correo se guarda cifrado y sirve, junto con la IP, para identificar a quien escribe y evitar abusos; no enviamos publicidad.</p>
        <p>Si el cliente elige «Continuar con Google», Google nos envía su correo, la confirmación de que está verificado y un identificador de su cuenta. Solo guardamos el correo; no pedimos su nombre, su foto, sus contactos ni acceso a su cuenta, y nunca le decimos a Google qué perfil visitaba. Google sí sabe que usó su cuenta en este sitio y trata ese dato según su propia política de privacidad. Quien no quiera usar Google puede registrarse con el código por correo.</p>
        <p>De los negocios que se registran (sex shops, clubes y reservados): los datos del negocio, que se publican al enviar el registro o, en los clubes y reservados, después de revisarlos, y el nombre y el correo opcional de quien hace el registro, que se guardan cifrados. El nombre nunca se publica, y el correo solo si quien registra marca la casilla para mostrarlo. Las fotos del negocio se publican después de revisarlas. No pedimos documentos de identidad a los negocios.</p>
        <p>De quienes reportan contenido: el motivo, los detalles y el correo de contacto, si lo dan. De todos los visitantes: la dirección IP y el navegador, por seguridad.</p>
        <p>Usamos solo cookies y almacenamiento local necesarios para que el sitio y su programa de referidos funcionen. Consulta la <Link href="/cookies" className="text-champagne">Política de cookies</Link>.</p>
      </S>
      <S t="3. Para qué los usamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Comprobar que la persona es mayor de 18 años y es quien dice ser.</li>
          <li>Publicar el perfil con los datos y archivos que la persona autorizó.</li>
          <li>Guardar la evidencia de las autorizaciones (versión del documento, fecha, hora e IP).</li>
          <li>Atender reportes, solicitudes de eliminación y requerimientos de autoridades.</li>
          <li>Prevenir fraude, suplantación y publicación de contenido sin consentimiento.</li>
        </ul>
        <p>No vendemos datos personales ni los usamos para fines distintos a estos.</p>
      </S>
      <S t="4. Qué se publica y qué no">
        <p>Solo se publican el nombre artístico, la edad pública, la ciudad, la categoría, las características físicas, los servicios y la descripción que la persona eligió, las fotos y videos aprobados y los medios de contacto que autorizó. Nunca se publican el nombre legal, el documento, la fecha de nacimiento ni la dirección.</p>
        <p>De las tiendas se publican el nombre, el logo, las fotos aprobadas, la descripción, los productos, la ciudad, los medios de contacto y, si tienen local físico, su dirección y horario. De los clubes y reservados se publican el nombre, el logo, las fotos aprobadas, la descripción, la dirección, el horario y los medios de contacto. Las fotos no pueden mostrar personas.</p>
      </S>
      <S t="5. Cómo los protegemos">
        <p>Los documentos y la fotografía de verificación se cifran antes de guardarse y solo el equipo de revisión puede verlos. Los datos privados se guardan cifrados. Los archivos se almacenan en un servicio privado y no tienen enlaces públicos permanentes.</p>
        <p>Usamos proveedores de alojamiento (Supabase y Cloudflare) que pueden tratar datos fuera de Colombia, en Brasil y Estados Unidos, con medidas de seguridad adecuadas y solo para prestar el servicio.</p>
        <p>Al registrar un negocio, el texto que escribes en la dirección y la ciudad se envían a Google Maps para sugerirte direcciones. No le enviamos tu nombre, tu correo ni tu dirección IP. Google trata esos datos según su <a className="text-champagne" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Política de privacidad</a>.</p>
      </S>
      <S t="6. Tus derechos">
        <p>Como titular puedes conocer, actualizar y rectificar tus datos, pedir prueba de la autorización, saber cómo se usan, revocar la autorización, pedir la supresión de tus datos y presentar quejas ante la Superintendencia de Industria y Comercio.</p>
        <p>
          Escríbenos a <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a> desde el correo con el que te registraste. Respondemos consultas en máximo 10 días hábiles y reclamos en máximo 15 días hábiles.
        </p>
      </S>
      <S t="7. Cuánto tiempo los guardamos">
        <p>Mientras el perfil exista. Si pides la eliminación o tu registro es rechazado, borramos datos, documentos y archivos, salvo la información mínima que la ley nos obligue a conservar.</p>
      </S>
      {/* Pendiente: revisión de un abogado en Colombia. */}
    </div>
  );
}
