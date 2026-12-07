import FormularioIngreso from "./FormularioIngreso";

export const metadata = { title: "Ingreso administrador" };

export default function PaginaIngreso() {
  return (
    <div className="mx-auto max-w-sm pt-16">
      <p className="font-label text-xs tracking-[.3em] text-champagne uppercase">Panel administrativo</p>
      <h1 className="mt-2 font-display text-4xl">Ingresar</h1>
      <FormularioIngreso />
    </div>
  );
}
