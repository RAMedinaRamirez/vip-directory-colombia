"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Único acceso general a la ayuda: botón flotante abajo a la izquierda. En la propia ayuda y en el panel no hace falta. */
export default function BotonAyuda() {
  const ruta = usePathname();
  if (ruta === "/ayuda" || ruta.startsWith("/admin")) return null;
  return (
    <Link
      href="/ayuda"
      aria-label="Ayuda"
      title="Ayuda"
      className="fixed bottom-4 left-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-champagne bg-onix font-display text-2xl text-champagne shadow-lg shadow-black/60 transition hover:bg-champagne hover:text-onix focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne print:hidden"
    >
      ?
    </Link>
  );
}
