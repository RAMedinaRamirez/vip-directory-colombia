import { Suspense } from "react";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";
import { resenasPublicas } from "@/lib/servidor/resenas";
import VistaInicio from "./VistaInicio";

async function Contenido() {
  const [perfiles, resenas] = await Promise.all([perfilesPublicos(), resenasPublicas()]);
  return <VistaInicio perfiles={perfiles} resenas={resenas.slice(0, 3)} />;
}

export default function Inicio() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Contenido />
    </Suspense>
  );
}
