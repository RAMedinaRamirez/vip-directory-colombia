/**
 * Servicios de visibilidad que se pagan con créditos publicitarios desde «Mi perfil».
 * Los créditos valen lo mismo que pesos colombianos dentro del directorio,
 * pero no son dinero: no se retiran, no se transfieren y solo pagan publicidad.
 * PRECIOS SUGERIDOS: el administrador los puede ajustar aquí.
 */
import { planes } from "./pagos";

export type TipoProducto = "portada" | "estado" | "premium" | "vip";

export type IdProducto =
  | "portada-7" | "portada-30"
  | "estado-1" | "estado-3" | "estado-7"
  | "premium-7" | "premium-30"
  | "vip-7" | "vip-30";

export interface Producto {
  id: IdProducto;
  tipo: TipoProducto;
  dias: number;
  precio: number;
  nombre: string;
}

export interface Grupo {
  tipo: TipoProducto;
  titulo: string;
  gancho: string;
  detalle: string;
  /** Lo que recibe la modelo, en frases cortas y concretas. */
  beneficios: string[];
  /** Duración que aparece elegida al abrir la tarjeta. */
  porDefecto: IdProducto;
  /** Se marca como «Recomendado · Más visitas». */
  recomendado?: boolean;
}

/** Cada grupo es un servicio; sus productos son las duraciones disponibles. Ordenados de menor a mayor precio. */
export const grupos: Grupo[] = [
  {
    tipo: "estado", titulo: "Aparecer en los estados", gancho: "Desde 24 horas",
    detalle: "Tu foto en los círculos de arriba del inicio. Al tocarla, se abre tu perfil a pantalla completa.",
    beneficios: ["Tu foto en los círculos del inicio", "Se abre a pantalla completa", "Ideal para probar o para un fin de semana"],
    porDefecto: "estado-3",
  },
  {
    tipo: "portada", titulo: "Aparecer en portada", gancho: "Lo primero que ven todos",
    detalle: "Tu tarjeta en los primeros lugares de la página de inicio, antes que el resto de perfiles.",
    beneficios: ["Primeros lugares de la página de inicio", "Te ve todo el que entra al directorio", "Más clics a tu perfil"],
    porDefecto: "portada-30",
  },
  {
    tipo: "premium", titulo: "Premium", gancho: "Etiqueta Premium",
    detalle: "Etiqueta Premium y posición destacada en el directorio, las ciudades y las búsquedas.",
    beneficios: ["Etiqueta Premium en tu perfil", "Arriba de los perfiles gratuitos", "Destacada en tu ciudad y en búsquedas"],
    porDefecto: "premium-30",
  },
  {
    tipo: "vip", titulo: "VIP", gancho: "Todo incluido",
    detalle: "Etiqueta VIP, primeros lugares en búsquedas y en tu ciudad, y aparición en portada incluida.",
    beneficios: ["Etiqueta VIP en tu perfil", "Primeros lugares en búsquedas y en tu ciudad", "Portada incluida, sin pagar aparte"],
    porDefecto: "vip-30",
    recomendado: true,
  },
];

const mensual = (id: "premium" | "vip") => planes.find((p) => p.id === id)!.mensual;

export const productos: Producto[] = [
  { id: "portada-7", tipo: "portada", dias: 7, precio: 46_000, nombre: "Portada 7 días" },
  { id: "portada-30", tipo: "portada", dias: 30, precio: 138_000, nombre: "Portada 30 días" },
  { id: "estado-1", tipo: "estado", dias: 1, precio: 11_500, nombre: "Estado 24 horas" },
  { id: "estado-3", tipo: "estado", dias: 3, precio: 28_900, nombre: "Estado 3 días" },
  { id: "estado-7", tipo: "estado", dias: 7, precio: 57_500, nombre: "Estado 7 días" },
  { id: "premium-7", tipo: "premium", dias: 7, precio: 34_900, nombre: "Premium 7 días" },
  { id: "premium-30", tipo: "premium", dias: 30, precio: mensual("premium"), nombre: "Premium 30 días" },
  { id: "vip-7", tipo: "vip", dias: 7, precio: 68_900, nombre: "VIP 7 días" },
  { id: "vip-30", tipo: "vip", dias: 30, precio: mensual("vip"), nombre: "VIP 30 días" },
];

export const productosDe = (tipo: TipoProducto) => productos.filter((p) => p.tipo === tipo);
/** Campo del perfil donde se guarda hasta cuándo está vigente cada servicio. */
export const campoVigencia = { portada: "portadaHasta", estado: "estadoHasta", premium: "premiumHasta", vip: "vipHasta" } as const;
export const textoDuracion = (dias: number) => (dias === 1 ? "24 horas" : `${dias} días`);
/** Precio aproximado por día, redondeado a centenas. */
export const precioDia = (p: Producto) => Math.round(p.precio / p.dias / 100) * 100;
/** Porcentaje que se ahorra frente a la duración más corta del mismo servicio (0 si es la más corta). */
export function ahorro(p: Producto): number {
  const base = productosDe(p.tipo)[0];
  if (base.id === p.id) return 0;
  return Math.round((1 - p.precio / p.dias / (base.precio / base.dias)) * 100);
}
