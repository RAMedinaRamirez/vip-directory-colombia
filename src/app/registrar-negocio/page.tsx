import FormularioNegocio from "./FormularioNegocio";

export const metadata = {
  title: "Registrar mi negocio",
  description: "Registra gratis tu sex shop, club o reservado en el directorio. Sin crear cuenta y sin documentos: solo los datos del negocio.",
  alternates: { canonical: "/registrar-negocio" },
};

export default async function PaginaRegistrarNegocio({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  const inicial = tipo === "tienda" || tipo === "club" ? tipo : "";
  return <FormularioNegocio key={inicial} inicial={inicial} />;
}
