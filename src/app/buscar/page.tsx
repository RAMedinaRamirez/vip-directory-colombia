import { Suspense } from "react";
import Directorio from "./Directorio";

export const metadata = { title: "Directorio" };

export default function PaginaBuscar() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 text-niebla">Cargando directorio…</div>}>
      <Directorio />
    </Suspense>
  );
}
