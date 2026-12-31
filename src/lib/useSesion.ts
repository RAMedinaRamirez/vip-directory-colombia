"use client";

import { useEffect, useState } from "react";

export type Sesion = { tipo: "modelo" | "cliente"; nombre: string };
const EVENTO = "vip-sesion";

/** Avisa al menú que alguien entró o salió sin recargar la página. */
export const avisarSesion = () => window.dispatchEvent(new Event(EVENTO));

/** Sesión abierta (modelo o cliente) para el saludo del menú. */
export function useSesion(): Sesion | null {
  const [sesion, setSesion] = useState<Sesion | null>(null);
  useEffect(() => {
    let turno = 0;
    const leer = () => {
      const mio = ++turno;
      fetch("/api/sesion", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (mio === turno) setSesion(d?.tipo ? d : null); })
        .catch(() => {});
    };
    leer();
    window.addEventListener(EVENTO, leer);
    return () => { turno = -1; window.removeEventListener(EVENTO, leer); };
  }, []);
  return sesion;
}
