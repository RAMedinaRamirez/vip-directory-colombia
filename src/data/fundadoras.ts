/** Oferta de lanzamiento «Fundadoras» y programa de referidos. */
/**
 * Créditos publicitarios (en COP) por tramo de cupos: la Fundadora n.º 1 a 100 recibe $300.000,
 * la 101 a 200 $200.000 y la 201 a 300 $100.000. No son dinero ni se pueden retirar.
 */
export const TRAMOS_FUNDADORAS = [
  { hasta: 100, creditos: 300_000 },
  { hasta: 200, creditos: 200_000 },
  { hasta: 300, creditos: 100_000 },
] as const;
export const CUPOS_FUNDADORAS = TRAMOS_FUNDADORAS[TRAMOS_FUNDADORAS.length - 1].hasta;
/** El premio más alto (primer tramo), para los textos «recibe hasta…». */
export const CREDITOS_FUNDADORA = TRAMOS_FUNDADORAS[0].creditos;

export interface EstadoPromocion {
  /** Fundadoras ya aprobadas. */
  usados: number;
  /** Cupos que quedan en total (0 a 300). */
  quedan: number;
  total: number;
  /** Créditos que recibe la próxima Fundadora (0 si se agotó). */
  creditos: number;
  /** Cupos que quedan con ese premio antes de bajar al siguiente tramo. */
  quedanTramo: number;
  /** Premio del tramo siguiente (0 si es el último). */
  creditosSiguiente: number;
}

/** Tramo vigente según cuántas Fundadoras hay aprobadas. */
export function estadoPromocion(usados: number): EstadoPromocion {
  const i = TRAMOS_FUNDADORAS.findIndex((t) => usados < t.hasta);
  const tramo = i >= 0 ? TRAMOS_FUNDADORAS[i] : null;
  return {
    usados,
    quedan: Math.max(0, CUPOS_FUNDADORAS - usados),
    total: CUPOS_FUNDADORAS,
    creditos: tramo?.creditos ?? 0,
    quedanTramo: tramo ? tramo.hasta - usados : 0,
    creditosSiguiente: i >= 0 ? (TRAMOS_FUNDADORAS[i + 1]?.creditos ?? 0) : 0,
  };
}
/** Créditos publicitarios que gana quien refiere, por cada referida aprobada. */
export const CREDITOS_REFERIDO = 50_000;
/** Clave en localStorage del navegador donde se guarda quién refirió a la persona. */
export const CLAVE_REFERIDO = "vip-referido";
/** El enlace de referido se recuerda 30 días. */
export const VIGENCIA_REFERIDO_MS = 30 * 24 * 3600_000;
export const SLUG_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** «de la 1 a la 100: $300.000; de la 101 a la 200: $200.000; …» */
export function textoTramos(formato: (n: number) => string) {
  return TRAMOS_FUNDADORAS.map((t, i) => `de la ${i ? TRAMOS_FUNDADORAS[i - 1].hasta + 1 : 1} a la ${t.hasta}, ${formato(t.creditos)}`).join("; ");
}
