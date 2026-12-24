/** Reglas y tipos de las reseñas, compartidos por el formulario y el servidor. */
export const LIMITES_RESENA = { autorMin: 2, autorMax: 40, textoMin: 20, textoMax: 600 };

export interface ResenaPublica {
  id: string;
  autor: string;
  calificacion: number;
  texto: string;
  creado: string;
}

export interface ResenaConPerfil extends ResenaPublica {
  slug: string;
  nombre: string;
  ciudad: string;
}

export function resumen(lista: ResenaPublica[]) {
  const total = lista.length;
  const promedio = total ? lista.reduce((s, r) => s + r.calificacion, 0) / total : 0;
  return { total, promedio, texto: promedio.toFixed(1).replace(".", ",") };
}
