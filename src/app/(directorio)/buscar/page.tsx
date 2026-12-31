import { Suspense } from "react";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";
import Directorio from "./Directorio";

export const metadata = { title: "Directorio" };

async function Contenido() {
  return <Directorio perfiles={await perfilesPublicos()} />;
}

export default function PaginaBuscar() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando directorio…</div>}>
      <Contenido />
    </Suspense>
  );
}
