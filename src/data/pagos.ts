/**
 * Configuración de cobro por transferencia Bre-B (sistema de pagos inmediatos
 * del Banco de la República). En producción estos valores los edita el
 * administrador. La llave y el titular son reales; se pueden cambiar con NEXT_PUBLIC_BREB_*.
 */
export const breB = {
  titular: process.env.NEXT_PUBLIC_BREB_TITULAR ?? "Rafael Medina",
  nit: process.env.NEXT_PUBLIC_NIT ?? "80024929",
  tipoLlave: "Llave Bre-B",
  llave: process.env.NEXT_PUBLIC_BREB_LLAVE ?? "0094113243", // llave real dada por Rafa (2026-12-20)
  banco: "Cuenta empresarial (por definir)",
  horasConfirmacion: 4,
  horario: "Todos los días de 8:00 a. m. a 10:00 p. m.",
};

export type IdPlan = "premium" | "vip";

export interface PlanPago {
  id: "gratuito" | IdPlan;
  nombre: string;
  mensual: number;
  beneficios: string[];
}

/** Precios DE EJEMPLO en COP. En producción los define el administrador. */
export const planes: PlanPago[] = [
  { id: "gratuito", nombre: "Gratuito", mensual: 0, beneficios: ["Registro y verificación", "Perfil básico", "Hasta 6 fotografías", "Aparición en resultados normales"] },
  { id: "premium", nombre: "Premium", mensual: 103900, beneficios: ["Mayor visibilidad", "Hasta 15 fotografías y 2 videos", "Distintivo premium", "Posición destacada en resultados", "Estadísticas de visitas"] },
  { id: "vip", nombre: "VIP", mensual: 218900, beneficios: ["Posición preferencial en portada", "Destacado en tu ciudad", "Galería ampliada: 20 fotos y 5 videos", "Estadísticas avanzadas", "Máxima exposición"] },
];

export const duraciones = [
  { meses: 1, texto: "1 mes", descuento: 0 },
  { meses: 3, texto: "3 meses", descuento: 0.1 },
  { meses: 6, texto: "6 meses", descuento: 0.2 },
];

export function precioPlan(mensual: number, meses: number): number {
  const d = duraciones.find((x) => x.meses === meses)?.descuento ?? 0;
  return Math.round(mensual * meses * (1 - d));
}

export const bancosOrigen = [
  "Bancolombia", "Nequi", "Davivienda", "Daviplata", "Banco de Bogotá", "BBVA", "Banco de Occidente",
  "Banco Popular", "Banco AV Villas", "Scotiabank Colpatria", "Banco Caja Social", "Banco Falabella",
  "Lulo Bank", "Nu Colombia", "Dale!", "Otro",
];
