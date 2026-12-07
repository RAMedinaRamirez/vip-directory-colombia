"use client";

import { useState, useSyncExternalStore } from "react";

const CLAVE = "vipdc-mayor-de-edad";

export default function AvisoEdad() {
  const [aceptado, setAceptado] = useState(false);
  const [rechazado, setRechazado] = useState(false);
  const guardado = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return !!localStorage.getItem(CLAVE);
      } catch {
        return false;
      }
    },
    () => true, // en el servidor no se muestra
  );
  const visible = !guardado && !aceptado;

  if (!visible) return null;

  function aceptar() {
    try {
      localStorage.setItem(CLAVE, new Date().toISOString());
    } catch {}
    setAceptado(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-onix/95 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="aviso-titulo">
      <div className="aparecer w-full max-w-md rounded-2xl border border-grafito bg-carbon p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/simbolo-gema.svg" alt="" className="mx-auto h-14 w-14" />
        <h2 id="aviso-titulo" className="mt-5 font-display text-3xl">Contenido para adultos</h2>
        {rechazado ? (
          <p className="mt-4 text-niebla">Este sitio es exclusivo para personas mayores de 18 años. Gracias por tu visita.</p>
        ) : (
          <>
            <p className="mt-4 leading-relaxed text-niebla">
              VIP Directory Colombia es un directorio publicitario para personas mayores de edad. Para continuar confirma
              que tienes 18 años o más y aceptas los términos de uso.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" className="boton" onClick={aceptar}>Soy mayor de 18 años</button>
              <button type="button" className="boton-linea" onClick={() => setRechazado(true)}>Salir</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
