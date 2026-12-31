import { Suspense } from "react";
import { perfilesPublicos } from "@/lib/servidor/perfilesPublicos";
import VistaInicio from "./VistaInicio";

async function Contenido() {
  return <VistaInicio perfiles={await perfilesPublicos()} />;
}

export default function Inicio() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Contenido />
    </Suspense>
  );
}
