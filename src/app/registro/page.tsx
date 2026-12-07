import { Suspense } from "react";
import Registro from "./Registro";

export const metadata = { title: "Publicar perfil" };

export default function PaginaRegistro() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-5 py-20 text-niebla">Cargando formulario…</div>}>
      <Registro />
    </Suspense>
  );
}
