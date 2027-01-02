"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Mapa del local. Google solo recibe datos del visitante (y puede usar sus cookies) si la persona pide ver el mapa (ver /cookies).
 */
export default function MapaNegocio({ nombre, lugar }: { nombre: string; lugar: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">Cómo llegar</h2>
      <div className="mt-3 h-80 overflow-hidden rounded-2xl border border-grafito bg-carbon">
        {visible ? (
          <iframe title={`Mapa de ${nombre}`} src={`https://www.google.com/maps?q=${encodeURIComponent(lugar)}&hl=es&z=16&output=embed`} className="h-full w-full" referrerPolicy="no-referrer" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="break-words">{lugar}</p>
            <button type="button" onClick={() => setVisible(true)} className="boton">Ver el mapa aquí</button>
            <p className="max-w-sm text-sm text-niebla">
              El mapa es de Google, que puede usar sus propias cookies. <Link href="/cookies" className="text-champagne hover:underline">Más información</Link>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
