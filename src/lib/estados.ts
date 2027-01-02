import type { Perfil } from "@/data/perfiles";

/** La fila de estados de la portada nunca muestra menos de estos círculos (si hay fotos publicadas). */
export const MINIMO_ESTADOS = 6;

export interface Estado {
  id: string;
  perfil: Perfil;
  foto?: string;
  mini?: string;
  marcada?: boolean;
  /** Pagado por la modelo; si no, es de relleno. */
  pagado: boolean;
}

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Primero los estados pagados, en el orden recibido. Si no llegan al mínimo, se completan con fotos
 * al azar de los perfiles publicados: una por modelo, y solo se repite modelo (con otra foto) si no hay más.
 * No guarda ni copia nada: usa las mismas fotos públicas del perfil.
 */
export function armarEstados(pagados: Perfil[], publicados: Perfil[], minimo = MINIMO_ESTADOS): Estado[] {
  const estados: Estado[] = pagados.map((p) => ({
    id: p.slug, perfil: p, foto: p.foto, mini: p.fotoMini, marcada: p.fotoMarcada, pagado: true,
  }));
  const conPago = new Set(pagados.map((p) => p.slug));
  const fotosDe = (p: Perfil) => mezclar((p.medios ?? []).filter((m) => m.tipo === "foto" && !(conPago.has(p.slug) && m.url === p.foto)));
  const libres = mezclar(publicados.filter((p) => !conPago.has(p.slug)));
  // Las que ya tienen un estado pagado solo entran si las demás no alcanzan.
  const grupos = [libres, mezclar(pagados)].map((g) => g.map((perfil) => ({ perfil, fotos: fotosDe(perfil) })));

  for (const grupo of grupos) {
    for (let vuelta = 0; estados.length < minimo && grupo.some((g) => g.fotos.length > vuelta); vuelta++) {
      for (const { perfil, fotos } of grupo) {
        const m = fotos[vuelta];
        if (!m || estados.length >= minimo) continue;
        estados.push({ id: `${perfil.slug}:${m.url}`, perfil, foto: m.url, mini: m.mini, marcada: m.marca, pagado: false });
      }
    }
  }
  return estados;
}
