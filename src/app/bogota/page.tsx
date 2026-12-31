import { Suspense } from "react";
import Directorio from "@/app/(directorio)/buscar/Directorio";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";

const BOGOTA = { nombre: "Bogotá", departamento: "Bogotá D.C." };

export const metadata = {
  title: "Buscador de Bogotá",
  description: "Busca entre los perfiles verificados de personas adultas en Bogotá.",
};

async function Contenido() {
  // Solo se envían al navegador los perfiles de Bogotá.
  const perfiles = (await perfilesPublicos()).filter((p) => p.ciudad === BOGOTA.nombre && p.departamento === BOGOTA.departamento);
  return <Directorio perfiles={perfiles} ciudadFija={BOGOTA} conTexto />;
}

export default function PaginaBogota() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando perfiles de Bogotá…</div>}>
      <Contenido />
    </Suspense>
  );
}
