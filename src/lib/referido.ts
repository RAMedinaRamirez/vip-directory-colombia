import { CLAVE_REFERIDO, SLUG_VALIDO, VIGENCIA_REFERIDO_MS } from "@/data/fundadoras";

/** Guarda en este navegador quién compartió el enlace (solo en el cliente). */
export function guardarReferido(slug: string | null) {
  if (!slug || !SLUG_VALIDO.test(slug) || slug.length > 80) return;
  try {
    localStorage.setItem(CLAVE_REFERIDO, JSON.stringify({ slug, en: Date.now() }));
  } catch {}
}

export function leerReferido(): string {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_REFERIDO) ?? "null") as { slug?: string; en?: number } | null;
    if (!v?.slug || !v.en || Date.now() - v.en > VIGENCIA_REFERIDO_MS) return "";
    return SLUG_VALIDO.test(v.slug) ? v.slug : "";
  } catch {
    return "";
  }
}
