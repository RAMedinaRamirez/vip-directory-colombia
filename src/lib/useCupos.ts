"use client";

import { useEffect, useState } from "react";
import type { EstadoPromocion } from "@/data/fundadoras";

type Cupos = EstadoPromocion;
let pedido: Promise<Cupos | null> | null = null;

/** Tramo vigente de la oferta Fundadoras. Se pide una sola vez por visita y lo comparten todos los componentes. */
export function useCupos(): Cupos | null {
  const [cupos, setCupos] = useState<Cupos | null>(null);
  useEffect(() => {
    pedido ??= fetch("/api/cupos")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && typeof d.quedan === "number" && typeof d.creditos === "number" ? (d as Cupos) : null))
      .catch(() => null);
    let vivo = true;
    pedido.then((c) => { if (vivo) setCupos(c); });
    return () => { vivo = false; };
  }, []);
  return cupos;
}
