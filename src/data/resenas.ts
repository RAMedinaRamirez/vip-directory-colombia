/** Reglas y tipos de las reseñas, compartidos por el formulario y el servidor. */
export const LIMITES_RESENA = { aliasMin: 2, aliasMax: 40, textoMin: 20, textoMax: 600 };

/** Enlaces, correos, usuarios o teléfonos: no se permiten en el alias ni en el texto. */
export const tieneContacto = (t: string) => /https?:|www\.|@|(?:\d[\s.-]*){7,}/i.test(t);

export interface ResenaPublica {
  id: string;
  autor: string;
  calificacion: number;
  texto: string;
  creado: string;
}

export function resumen(lista: ResenaPublica[]) {
  const total = lista.length;
  const promedio = total ? lista.reduce((s, r) => s + r.calificacion, 0) / total : 0;
  return { total, promedio, texto: promedio.toFixed(1).replace(".", ",") };
}
