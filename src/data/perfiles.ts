import { slugify } from "@/lib/slug";
import { categorias, servicios as listaServicios, type Categoria, type ClaveCaracteristica, type ClaveMedida, type Contacto, type DatosContacto } from "./catalogo";

/**
 * Perfiles DE EJEMPLO para el prototipo. Nombres y datos inventados.
 * En producción vendrán de PostgreSQL y solo se publican perfiles
 * con identidad, mayoría de edad y consentimientos verificados.
 */
export type Plan = "gratuito" | "premium" | "vip";

export interface Perfil {
  slug: string;
  nombre: string;
  edad: number;
  ciudad: string;
  departamento: string;
  nacionalidad: string;
  estatura: number; // cm
  cabello: string;
  ojos: string;
  plan: Plan;
  verificado: boolean;
  fotos: number;
  videos: number;
  publicado: string; // AAAA-MM-DD
  descripcion: string;
  idiomas: string[];
  contacto: Contacto;
  categoria: Categoria;
  atributos: Partial<Record<ClaveCaracteristica, string>>;
  medidas?: Partial<Record<ClaveMedida, string>>;
  servicios: string[];
  peso?: number | null;
  tono: number; // matiz de la foto de marcador
  /** Perfiles reales: foto principal y medios aprobados (URL servidas por /api/medios). */
  foto?: string;
  /** Versión pequeña de la foto principal, para tarjetas y círculos. */
  fotoMini?: string;
  /** La foto principal ya trae la marca de agua grabada. */
  fotoMarcada?: boolean;
  medios?: Array<{ url: string; mini?: string; marca: boolean; tipo: "foto" | "video" }>;
  caracteristicas?: string;
  datosContacto?: DatosContacto;
  /** Distintivo de la oferta de lanzamiento. */
  fundadora?: boolean;
  /** Tiene un estado vigente (círculo en la portada, pagado con créditos). */
  estado?: boolean;
  /** Pagó aparecer en los primeros lugares de la portada. */
  portada?: boolean;
}

type Fila = [string, number, string, string, string, number, string, string, Plan, boolean, number, number, string, number];

const filas: Fila[] = [
  ["Valentina Rossi", 24, "Bogotá", "Bogotá D.C.", "Colombiana", 168, "Castaño", "Café", "vip", true, 18, 3, "2026-12-05", 30],
  ["Isabella Marín", 27, "Medellín", "Antioquia", "Colombiana", 172, "Negro", "Café", "vip", true, 20, 4, "2026-12-03", 15],
  ["Camila Duarte", 23, "Cali", "Valle del Cauca", "Colombiana", 164, "Castaño claro", "Verde", "premium", true, 14, 2, "2026-12-06", 340],
  ["Sofía Arango", 29, "Cartagena", "Bolívar", "Colombiana", 170, "Rubio", "Azul", "premium", true, 12, 1, "2026-12-01", 20],
  ["Luciana Prado", 25, "Barranquilla", "Atlántico", "Venezolana", 166, "Negro", "Negro", "premium", true, 10, 2, "2026-11-29", 5],
  ["Mariana Vélez", 22, "Medellín", "Antioquia", "Colombiana", 161, "Castaño", "Miel", "gratuito", true, 6, 0, "2026-12-06", 25],
  ["Antonella Ruiz", 31, "Bogotá", "Bogotá D.C.", "Argentina", 175, "Rubio", "Verde", "vip", true, 20, 5, "2026-11-30", 40],
  ["Gabriela Soto", 26, "Bucaramanga", "Santander", "Colombiana", 167, "Rojizo", "Café", "premium", true, 9, 1, "2026-12-04", 10],
  ["Daniela Cruz", 28, "Pereira", "Risaralda", "Colombiana", 163, "Castaño", "Café", "gratuito", false, 4, 0, "2026-12-06", 350],
  ["Paula Montoya", 24, "Manizales", "Caldas", "Colombiana", 169, "Negro", "Miel", "gratuito", true, 5, 0, "2026-12-02", 28],
  ["Renata Lozano", 30, "Santa Marta", "Magdalena", "Colombiana", 171, "Castaño oscuro", "Café", "premium", true, 11, 2, "2026-11-28", 18],
  ["Juliana Ríos", 21, "Cali", "Valle del Cauca", "Colombiana", 158, "Negro", "Negro", "gratuito", true, 3, 0, "2026-12-05", 0],
  ["Victoria León", 33, "Cúcuta", "Norte de Santander", "Venezolana", 174, "Castaño", "Verde", "premium", false, 8, 1, "2026-12-03", 35],
  ["Alejandra Peña", 27, "Ibagué", "Tolima", "Colombiana", 165, "Rubio oscuro", "Café", "gratuito", true, 7, 0, "2026-11-27", 12],
  ["Natalia Cárdenas", 25, "Villavicencio", "Meta", "Colombiana", 162, "Castaño", "Café", "gratuito", true, 4, 0, "2026-12-01", 22],
  ["Emilia Herrera", 26, "Bogotá", "Bogotá D.C.", "Colombiana", 170, "Negro", "Miel", "premium", true, 15, 3, "2026-12-06", 8],
];

const descripciones = [
  "Amante del arte, la buena conversación y los planes tranquilos. Atención puntual y trato cordial.",
  "Profesional, discreta y muy organizada. Me gusta la música, el diseño y los restaurantes con historia.",
  "Alegre y espontánea. Disfruto viajar, bailar salsa y conocer los rincones de mi ciudad.",
  "Elegante y de pocas palabras. Me interesan la moda, la fotografía y el cine clásico.",
];

export const perfiles: Perfil[] = filas.map((f, i) => ({
  slug: slugify(f[0]),
  nombre: f[0],
  edad: f[1],
  ciudad: f[2],
  departamento: f[3],
  nacionalidad: f[4],
  estatura: f[5],
  cabello: f[6],
  ojos: f[7],
  plan: f[8],
  verificado: f[9],
  fotos: f[10],
  videos: f[11],
  publicado: f[12],
  tono: f[13],
  descripcion: descripciones[i % descripciones.length],
  idiomas: i % 3 === 0 ? ["Español", "Inglés"] : ["Español"],
  contacto: { whatsapp: true, llamadas: i % 2 === 0, sms: i % 4 === 0, telegram: i % 3 === 0, correo: i % 3 !== 1 },
  categoria: i % 5 === 4 ? categorias[1] : categorias[0],
  atributos: {
    piel: ["Blanca", "Trigueña", "Morena", "Negra"][i % 4],
    contextura: ["Delgada", "Atlética", "Media", "Curvilínea"][i % 4],
    colorCabello: f[6].startsWith("Castaño") ? f[6] : f[6] === "Rubio oscuro" ? "Rubio" : f[6] === "Rojizo" ? "Pelirrojo" : f[6],
    largoCabello: ["Largo", "Medio", "Muy largo"][i % 3],
    formaCabello: ["Liso", "Ondulado", "Rizado"][i % 3],
    ojos: f[7],
  },
  servicios: listaServicios.filter((_, j) => (i + j) % 3 === 0),
  estado: [0, 2, 4, 6, 7, 10, 15].includes(i),
}));

export function buscarPerfil(slug: string) {
  return perfiles.find((p) => p.slug === slug);
}

const pesoPlan: Record<Plan, number> = { vip: 3, premium: 2, gratuito: 1 };

export type Orden = "destacados" | "recientes" | "verificados" | "premium";

export function ordenar(lista: Perfil[], orden: Orden): Perfil[] {
  const copia = [...lista];
  switch (orden) {
    case "recientes":
      return copia.sort((a, b) => b.publicado.localeCompare(a.publicado));
    case "verificados":
      return copia.sort((a, b) => Number(b.verificado) - Number(a.verificado) || pesoPlan[b.plan] - pesoPlan[a.plan]);
    case "premium":
      return copia.filter((p) => p.plan !== "gratuito").sort((a, b) => pesoPlan[b.plan] - pesoPlan[a.plan]);
    default:
      return copia.sort((a, b) => pesoPlan[b.plan] - pesoPlan[a.plan] || b.fotos - a.fotos);
  }
}

export const valoresUnicos = (lista: Perfil[], campo: "nacionalidad" | "cabello") =>
  Array.from(new Set(lista.map((p) => p[campo]).filter(Boolean))).sort();
export const nacionalidades = valoresUnicos(perfiles, "nacionalidad");
export const coloresCabello = valoresUnicos(perfiles, "cabello");
