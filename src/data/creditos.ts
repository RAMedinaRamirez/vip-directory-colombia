/**
 * Lo que se puede pagar con créditos publicitarios desde «Mi perfil».
 * Los créditos valen lo mismo que pesos colombianos dentro del directorio,
 * pero no son dinero: no se retiran, no se transfieren y solo pagan publicidad.
 */
import { planes } from "./pagos";

export type IdProducto = "premium-30" | "vip-30" | "estado-1" | "estado-3" | "estado-7";

export interface Producto {
  id: IdProducto;
  nombre: string;
  detalle: string;
  precio: number;
  dias: number;
  tipo: "premium" | "vip" | "estado";
}

const mensual = (id: "premium" | "vip") => planes.find((p) => p.id === id)!.mensual;

export const productos: Producto[] = [
  { id: "estado-1", tipo: "estado", dias: 1, precio: 10_000, nombre: "Estado 24 horas", detalle: "Tu foto en los círculos de la portada durante un día." },
  { id: "estado-3", tipo: "estado", dias: 3, precio: 25_000, nombre: "Estado 3 días", detalle: "Tu foto en los círculos de la portada durante tres días." },
  { id: "estado-7", tipo: "estado", dias: 7, precio: 50_000, nombre: "Estado 7 días", detalle: "Tu foto en los círculos de la portada durante una semana." },
  { id: "premium-30", tipo: "premium", dias: 30, precio: mensual("premium"), nombre: "Premium 1 mes", detalle: "Distintivo Premium y posición destacada en resultados." },
  { id: "vip-30", tipo: "vip", dias: 30, precio: mensual("vip"), nombre: "VIP 1 mes", detalle: "Portada, destacado en tu ciudad y máxima exposición." },
];

export const productosEstado = productos.filter((p) => p.tipo === "estado");
