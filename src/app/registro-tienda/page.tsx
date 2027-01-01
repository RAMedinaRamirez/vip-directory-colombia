import FormularioTienda from "./FormularioTienda";

export const metadata = {
  title: "Registra tu sex shop",
  description: "Registra gratis tu sex shop en el directorio. Sin crear cuenta y sin documentos: solo los datos de la tienda.",
  alternates: { canonical: "/registro-tienda" },
};

export default function PaginaRegistroTienda() {
  return <FormularioTienda />;
}
