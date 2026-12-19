"use client";

import Link from "next/link";
import { useState } from "react";

const enlaces = [
  { href: "/buscar", texto: "Directorio" },
  { href: "/#ciudades", texto: "Ciudades" },
  { href: "/publica-gratis", texto: "Publica gratis" },
  { href: "/planes", texto: "Planes" },
  { href: "/ayuda", texto: "Ayuda" },
];

export default function Encabezado() {
  const [abierto, setAbierto] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-grafito/70 bg-onix/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 py-3">
        <Link href="/" aria-label="VIP Directory Colombia, inicio" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/logo-horizontal-fondo-oscuro.svg" alt="VIP Directory Colombia" className="h-10 w-auto sm:h-11" />
        </Link>
        <nav className="hidden items-center gap-8 font-label text-sm tracking-widest text-niebla uppercase md:flex">
          {enlaces.map((e) => (
            <Link key={e.href} href={e.href} className="transition hover:text-champagne">
              {e.texto}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link href="/ingresar" className="font-label text-sm tracking-widest text-marfil uppercase hover:text-champagne">
            Ingresar
          </Link>
          <Link href="/registro" className="boton">Publicar perfil</Link>
        </div>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-grafito md:hidden"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          <span className="relative block h-3 w-5">
            <span className={`absolute left-0 h-px w-5 bg-champagne transition ${abierto ? "top-1.5 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 h-px w-5 bg-champagne transition ${abierto ? "top-1.5 -rotate-45" : "top-3"}`} />
          </span>
        </button>
      </div>
      {abierto && (
        <nav className="border-t border-grafito px-5 pt-2 pb-6 md:hidden">
          {[...enlaces, { href: "/ingresar", texto: "Ingresar" }].map((e) => (
            <Link
              key={e.href}
              href={e.href}
              onClick={() => setAbierto(false)}
              className="block border-b border-grafito/60 py-3.5 font-label tracking-widest text-marfil uppercase"
            >
              {e.texto}
            </Link>
          ))}
          <Link href="/registro" onClick={() => setAbierto(false)} className="boton mt-5 w-full">
            Publicar perfil
          </Link>
        </nav>
      )}
    </header>
  );
}
