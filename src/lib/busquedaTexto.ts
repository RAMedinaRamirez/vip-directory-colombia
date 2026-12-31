import { caracteristicas, clavesCaracteristicas } from "@/data/catalogo";
import type { Perfil } from "@/data/perfiles";
import { slugify } from "./slug";

/** Palabras que no ayudan a distinguir perfiles. */
const vacias = new Set(["de", "del", "la", "las", "el", "los", "en", "con", "y", "a", "una", "un", "bogota"]);

/** Otras formas de decir lo mismo que usa la ficha. */
const sinonimos: Record<string, string> = { pelo: "cabello" };

const palabras = (texto: string) => slugify(texto).split("-").filter(Boolean);

/** Quita género y plural para que "rubia" encuentre "Rubio" y "verdes" encuentre "Verde". */
const raiz = (p: string) => (p.length > 4 ? p.replace(/(es|os|as|o|a|e|s)$/, "") : p);

function palabrasDelPerfil(p: Perfil): string[] {
  const atributos = clavesCaracteristicas
    .filter((k) => p.atributos[k] && p.atributos[k] !== "No")
    .map((k) => `${caracteristicas[k].etiqueta} ${p.atributos[k]}`);
  return palabras([p.nombre, p.nacionalidad, p.categoria, `${p.edad} años`, p.descripcion, p.caracteristicas ?? "", ...atributos, ...p.servicios].join(" "));
}

/** true si el perfil contiene todas las palabras buscadas, sin importar tildes ni mayúsculas. */
export function coincideTexto(p: Perfil, texto: string): boolean {
  const buscadas = palabras(texto).filter((x) => !vacias.has(x)).map((x) => raiz(sinonimos[x] ?? x));
  if (buscadas.length === 0) return true;
  const propias = palabrasDelPerfil(p);
  return buscadas.every((b) => propias.some((x) => x.startsWith(b)));
}
