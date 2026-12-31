import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-24 text-center">
      <h1 className="font-display text-5xl">Página no encontrada</h1>
      <p className="mt-4 text-niebla">El perfil o la página que buscas no existe o ya no está publicado.</p>
      <Link href="/" className="boton mt-8">Volver al inicio</Link>
    </div>
  );
}
