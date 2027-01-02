"use client";

import Link from "next/link";
import { useState } from "react";
import { RUTA_CLUBES } from "@/data/clubes";
import { CREDITOS_FUNDADORA } from "@/data/fundadoras";
import { RUTA_TIENDAS } from "@/data/tiendas";
import { formatoCOP } from "@/lib/slug";
import { useCupos } from "@/lib/useCupos";
import { useSesion } from "@/lib/useSesion";

/** Cierra la sesión del cliente y recarga, para que toda la página quede como visitante. */
async function salirCliente() {
  const r = await fetch("/api/clientes", { method: "DELETE" }).catch(() => null);
  if (r?.ok) window.location.reload();
}

/** Anuncio de la oferta Fundadoras, pegado al botón de publicar. */
function AnuncioCreditos({ className = "" }: { className?: string }) {
  const cupos = useCupos();
  return (
    <Link
      href="/publica-gratis"
      className={`brillo inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-oro via-champagne to-champagne-claro py-1.5 pr-3.5 pl-1.5 font-label text-onix shadow-[0_0_24px_rgba(203,182,138,.35)] transition hover:brightness-110 ${className}`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-onix text-champagne" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5"><path d="M8 1.5 L13 6 L8 14.5 L3 6 Z" fill="currentColor" /></svg>
      </span>
      <span className="leading-none">
        <span className="hidden text-[10px] tracking-widest whitespace-nowrap uppercase opacity-80 sm:block">
          {cupos && cupos.quedan > 0 ? <>Quedan <strong className="tabular-nums">{cupos.quedanTramo}</strong> cupos · recibe</> : "Publica y recibe"}
        </span>
        <span className="block text-sm font-semibold whitespace-nowrap">
          {cupos?.quedan === 0 ? (
            "Publica tu perfil gratis"
          ) : (
            <>
              <span className="sm:hidden">Recibe </span>{formatoCOP(cupos?.creditos || CREDITOS_FUNDADORA)} <span className="hidden font-normal sm:inline">de saldo</span>
            </>
          )}
        </span>
      </span>
    </Link>
  );
}

const enlaces = [
  { href: "/buscar", texto: "Perfiles" },
  { href: RUTA_CLUBES, texto: "Clubes y reservados" },
  { href: RUTA_TIENDAS, texto: "Sex shops" },
  { href: "/publica-gratis", texto: "Publica gratis" },
];

export default function Encabezado() {
  const [abierto, setAbierto] = useState(false);
  const sesion = useSesion();
  return (
    <header className="sticky top-0 z-40 border-b border-grafito/70 bg-onix/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <Link href="/" aria-label="VIP Directory Colombia, inicio" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/logo-horizontal-fondo-oscuro.svg" alt="VIP Directory Colombia" className="h-7 w-auto sm:h-11" />
        </Link>
        <nav className="hidden items-center gap-2.5 font-label text-[13px] tracking-wider text-niebla uppercase lg:flex xl:gap-6 xl:text-sm xl:tracking-widest">
          {enlaces.filter((e) => e.href !== "/publica-gratis").map((e) => (
            <Link key={e.href} href={e.href} className="whitespace-nowrap transition hover:text-champagne">
              {e.texto}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          {!sesion ? (
            <Link href="/ingresar" className="hidden font-label text-[13px] tracking-wider text-marfil uppercase hover:text-champagne lg:inline xl:text-sm xl:tracking-widest">
              Ingresar
            </Link>
          ) : sesion.tipo === "modelo" ? (
            <Link href="/mi-perfil" title="Ir a mi perfil" className="group hidden max-w-32 text-right font-label leading-tight lg:block xl:max-w-44">
              <span className="block text-xs text-niebla">Bienvenido(a)</span>
              <span className="block truncate text-sm text-champagne group-hover:text-champagne-claro">{sesion.nombre}</span>
            </Link>
          ) : (
            <div className="hidden max-w-36 text-right font-label leading-tight lg:block xl:max-w-44">
              <span className="block text-xs whitespace-nowrap text-niebla">
                Bienvenido(a) · <button type="button" onClick={() => void salirCliente()} className="text-marfil hover:text-champagne">Salir</button>
              </span>
              <span className="block truncate text-sm text-champagne" title={sesion.nombre}>{sesion.nombre}</span>
            </div>
          )}
          <AnuncioCreditos />
          <span className="hidden md:block">
            <Link href="/registro" className="boton whitespace-nowrap lg:px-4 xl:px-6">Publicar perfil</Link>
          </span>
          <button
            type="button"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-grafito lg:hidden"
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
      </div>
      {abierto && (
        <nav className="border-t border-grafito px-5 pt-2 pb-6 lg:hidden">
          {sesion?.tipo === "modelo" && (
            <Link href="/mi-perfil" onClick={() => setAbierto(false)} className="flex items-center justify-between gap-4 border-b border-grafito/60 py-3.5 font-label">
              <span className="min-w-0 truncate">Bienvenido(a), <span className="text-champagne">{sesion.nombre}</span></span>
              <span className="shrink-0 text-sm text-niebla">Mi perfil</span>
            </Link>
          )}
          {sesion?.tipo === "cliente" && (
            <div className="flex items-center justify-between gap-4 border-b border-grafito/60 font-label">
              <span className="min-w-0 truncate py-3.5">Bienvenido(a), <span className="text-champagne">{sesion.nombre}</span></span>
              <button type="button" onClick={() => void salirCliente()} className="shrink-0 py-3.5 pl-4 text-sm text-niebla">Salir</button>
            </div>
          )}
          {(sesion ? enlaces : [...enlaces, { href: "/ingresar", texto: "Ingresar" }]).map((e) => (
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
