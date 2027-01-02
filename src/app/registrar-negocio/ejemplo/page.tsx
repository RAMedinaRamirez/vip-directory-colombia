import FichaTienda from "@/components/FichaTienda";

export const metadata = { title: "Ejemplo de anuncio de un negocio", robots: { index: false } };

/** Anuncio inventado para mostrar cómo queda. No está en la base de datos ni en la lista de sex shops. */
export default function PaginaEjemplo() {
  return (
    <FichaTienda
      ejemplo
      tienda={{
        slug: "ejemplo", nombre: "Boutique Ejemplo", modalidad: "fisica", departamento: "Bogotá D.C.", ciudad: "Bogotá",
        descripcion: "Tienda para adultos con atención discreta y asesoría sin afán. Tenemos lencería, aceites, juegos de pareja y cajas de regalo listas para entregar.",
        productos: ["Lencería", "Lubricantes y aceites", "Juegos de pareja", "Regalos y despedidas"],
        direccion: "Plaza de Bolívar", horario: "Lunes a sábado, 10 a. m. a 8 p. m.", envios: "nacional",
        whatsapp: "+573000000000", telefono: "", sitio: "", instagram: "", correo: "hola@boutique.example",
        logo: "/ejemplo/logo.png", fachada: "/ejemplo/fachada.jpg", fotos: ["/ejemplo/vitrina.jpg", "/ejemplo/estantes.jpg", "/ejemplo/regalos.jpg"],
      }}
    />
  );
}
