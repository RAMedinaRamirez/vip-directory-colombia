/** Categorías, características y servicios del directorio (registro, perfil y buscador). */

export const categorias = [
  "Escorts", "Masajes Eróticos", "Trans y Travestis", "Escorts Gay", "Gigolos", "Contactos", "Servicios Virtuales", "Sex Shop",
] as const;
export type Categoria = (typeof categorias)[number];

/** Los sex shops son tiendas: tienen su propio registro (ver src/data/tiendas.ts) y una persona no puede elegir esta categoría. */
export const CATEGORIA_TIENDA = "Sex Shop" satisfies Categoria;

/** Categorías retiradas por decisión del dueño: ya no se ofrecen en los filtros ni en el registro. */
const retiradas: readonly string[] = ["Gigolos", "Contactos", "Servicios Virtuales"] satisfies Categoria[];

/** Categorías que una persona puede elegir al registrarse, y las mismas que ofrecen los filtros. */
export const categoriasPersona: readonly string[] = categorias.filter((c) => c !== CATEGORIA_TIENDA && !retiradas.includes(c));

/** Características con opciones fijas (select). */
export const caracteristicas = {
  piel: { etiqueta: "Color de piel", opciones: ["Blanca", "Trigueña", "Morena", "Negra"] },
  contextura: { etiqueta: "Contextura", opciones: ["Delgada", "Atlética", "Media", "Curvilínea", "Gruesa"] },
  busto: { etiqueta: "Tipo de busto", opciones: ["Natural", "Operado"] },
  colorCabello: { etiqueta: "Color del cabello", opciones: ["Negro", "Castaño oscuro", "Castaño", "Castaño claro", "Rubio", "Pelirrojo", "Fantasía", "Canoso"] },
  largoCabello: { etiqueta: "Largo del cabello", opciones: ["Muy corto", "Corto", "Medio", "Largo", "Muy largo"] },
  formaCabello: { etiqueta: "Forma del cabello", opciones: ["Liso", "Ondulado", "Rizado", "Afro"] },
  ojos: { etiqueta: "Color de ojos", opciones: ["Café", "Negro", "Miel", "Verde", "Azul", "Gris"] },
  vello: { etiqueta: "Vello púbico", opciones: ["Depilado", "Recortado", "Natural"] },
  tatuajes: { etiqueta: "Tatuajes", opciones: ["No", "Pocos", "Varios", "Muchos"] },
  perforaciones: { etiqueta: "Perforaciones", opciones: ["No", "Pocas", "Varias"] },
} as const;
export type ClaveCaracteristica = keyof typeof caracteristicas;
export const clavesCaracteristicas = Object.keys(caracteristicas) as ClaveCaracteristica[];

/** Características de texto libre. */
export const medidas = {
  tallaPantalon: "Talla del pantalón",
  tallaBrasier: "Talla del brasier",
} as const;
export type ClaveMedida = keyof typeof medidas;

export const servicios = [
  "Besos", "Sexo anal", "¿Permite oral vaginal?", "Corrida en la cara (CIF)",
  "Corrida en boca (CIM)", "Estimulación manual", "Sexo en grupo", "Masaje erótico",
  "Striptease", "Garganta profunda", "Oral natural", "Atención a mujeres",
  "Atención a parejas", "Beso negro",
] as const;

export const mediosContacto = [
  { clave: "whatsapp", texto: "WhatsApp" },
  { clave: "llamadas", texto: "Llamadas" },
  { clave: "sms", texto: "Mensaje de texto" },
  { clave: "telegram", texto: "Telegram" },
  { clave: "correo", texto: "Correo" },
] as const;
export type MedioContacto = (typeof mediosContacto)[number]["clave"];
export type Contacto = Record<MedioContacto, boolean>;

/** "1,65" / "1.65" / "165" → 165 cm. */
export function aCentimetros(v: string): number | null {
  const n = Number(String(v).replace(",", ".").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return null;
  const cm = n < 3 ? Math.round(n * 100) : Math.round(n);
  return cm >= 120 && cm <= 230 ? cm : null;
}

export type DatosContacto = { whatsapp?: string; telefono?: string; telegram?: string; correo?: string };

/** Acepta el formato anterior ({ telefono }) y el nuevo ({ llamadas, sms, telegram }). */
export function normalizarContacto(c: Partial<Record<string, boolean>> | undefined): Contacto {
  return {
    whatsapp: !!c?.whatsapp,
    llamadas: !!(c?.llamadas ?? c?.telefono),
    sms: !!c?.sms,
    telegram: !!c?.telegram,
    correo: !!c?.correo,
  };
}

/** Enlace y texto de cada medio para el perfil público. */
export function enlaceContacto(medio: MedioContacto, d: DatosContacto): { texto: string; href: string } | null {
  const num = (v?: string) => {
    const n = (v ?? "").replace(/[^\d+]/g, "");
    return n;
  };
  switch (medio) {
    case "whatsapp": {
      const n = num(d.whatsapp || d.telefono).replace(/^\+/, "");
      return n ? { texto: d.whatsapp || d.telefono || "", href: `https://wa.me/${n.length === 10 ? `57${n}` : n}` } : null;
    }
    case "llamadas":
      return d.telefono ? { texto: d.telefono, href: `tel:${num(d.telefono)}` } : null;
    case "sms":
      return d.telefono ? { texto: d.telefono, href: `sms:${num(d.telefono)}` } : null;
    case "telegram": {
      const u = (d.telegram ?? "").replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "");
      return u ? { texto: `@${u}`, href: `https://t.me/${encodeURIComponent(u)}` } : null;
    }
    case "correo":
      return d.correo ? { texto: d.correo, href: `mailto:${d.correo}` } : null;
  }
}
