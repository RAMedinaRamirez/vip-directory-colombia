import { slugify } from "@/lib/slug";

/**
 * Estructura geográfica de Colombia: 32 departamentos + Bogotá D.C.
 * En producción vendrá de PostgreSQL (tabla `departamentos` y `municipios`,
 * cargada desde la codificación DIVIPOLA del DANE) y será administrable.
 * Aquí se incluye la capital y los municipios principales de cada uno.
 */
export interface Departamento {
  nombre: string;
  slug: string;
  capital: string;
  municipios: string[];
}

const base: Array<[string, string, string[]]> = [
  ["Amazonas", "Leticia", ["Leticia", "Puerto Nariño"]],
  ["Antioquia", "Medellín", ["Medellín", "Bello", "Itagüí", "Envigado", "Sabaneta", "Rionegro", "Apartadó", "Turbo", "Caucasia"]],
  ["Arauca", "Arauca", ["Arauca", "Saravena", "Tame", "Arauquita"]],
  ["Atlántico", "Barranquilla", ["Barranquilla", "Soledad", "Malambo", "Puerto Colombia", "Sabanalarga"]],
  ["Bogotá D.C.", "Bogotá", ["Bogotá"]],
  ["Bolívar", "Cartagena", ["Cartagena", "Magangué", "Turbaco", "El Carmen de Bolívar", "Arjona"]],
  ["Boyacá", "Tunja", ["Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Paipa", "Villa de Leyva"]],
  ["Caldas", "Manizales", ["Manizales", "La Dorada", "Chinchiná", "Villamaría", "Riosucio"]],
  ["Caquetá", "Florencia", ["Florencia", "San Vicente del Caguán", "Puerto Rico"]],
  ["Casanare", "Yopal", ["Yopal", "Aguazul", "Villanueva", "Paz de Ariporo"]],
  ["Cauca", "Popayán", ["Popayán", "Santander de Quilichao", "Puerto Tejada", "Patía"]],
  ["Cesar", "Valledupar", ["Valledupar", "Aguachica", "Agustín Codazzi", "Bosconia"]],
  ["Chocó", "Quibdó", ["Quibdó", "Istmina", "Bahía Solano", "Nuquí"]],
  ["Córdoba", "Montería", ["Montería", "Cereté", "Lorica", "Sahagún", "Montelíbano"]],
  ["Cundinamarca", "Bogotá", ["Soacha", "Chía", "Zipaquirá", "Facatativá", "Fusagasugá", "Girardot", "Mosquera", "Madrid", "Cajicá"]],
  ["Guainía", "Inírida", ["Inírida"]],
  ["Guaviare", "San José del Guaviare", ["San José del Guaviare", "El Retorno"]],
  ["Huila", "Neiva", ["Neiva", "Pitalito", "Garzón", "La Plata"]],
  ["La Guajira", "Riohacha", ["Riohacha", "Maicao", "Uribia", "San Juan del Cesar", "Fonseca"]],
  ["Magdalena", "Santa Marta", ["Santa Marta", "Ciénaga", "Fundación", "El Banco"]],
  ["Meta", "Villavicencio", ["Villavicencio", "Acacías", "Granada", "Puerto López"]],
  ["Nariño", "Pasto", ["Pasto", "Tumaco", "Ipiales", "Túquerres"]],
  ["Norte de Santander", "Cúcuta", ["Cúcuta", "Ocaña", "Villa del Rosario", "Los Patios", "Pamplona"]],
  ["Putumayo", "Mocoa", ["Mocoa", "Puerto Asís", "Orito", "Valle del Guamuez"]],
  ["Quindío", "Armenia", ["Armenia", "Calarcá", "Montenegro", "La Tebaida", "Quimbaya"]],
  ["Risaralda", "Pereira", ["Pereira", "Dosquebradas", "Santa Rosa de Cabal", "La Virginia"]],
  ["San Andrés y Providencia", "San Andrés", ["San Andrés", "Providencia"]],
  ["Santander", "Bucaramanga", ["Bucaramanga", "Floridablanca", "Girón", "Piedecuesta", "Barrancabermeja", "San Gil"]],
  ["Sucre", "Sincelejo", ["Sincelejo", "Corozal", "Sampués", "Tolú"]],
  ["Tolima", "Ibagué", ["Ibagué", "Espinal", "Melgar", "Honda", "Chaparral"]],
  ["Valle del Cauca", "Cali", ["Cali", "Palmira", "Buenaventura", "Tuluá", "Buga", "Cartago", "Jamundí", "Yumbo"]],
  ["Vaupés", "Mitú", ["Mitú"]],
  ["Vichada", "Puerto Carreño", ["Puerto Carreño", "La Primavera", "Cumaribo"]],
];

export const departamentos: Departamento[] = base.map(([nombre, capital, municipios]) => ({
  nombre,
  slug: slugify(nombre),
  capital,
  municipios,
}));

export interface Ciudad {
  nombre: string;
  slug: string;
  departamento: string;
}

export const ciudades: Ciudad[] = departamentos.flatMap((d) =>
  d.municipios.map((m) => ({ nombre: m, slug: slugify(m), departamento: d.nombre })),
);

export function buscarCiudad(slug: string): Ciudad | undefined {
  return ciudades.find((c) => c.slug === slug);
}

export const ciudadesPrincipales = [
  "Bogotá", "Medellín", "Cali", "Cartagena", "Barranquilla", "Bucaramanga",
  "Pereira", "Manizales", "Cúcuta", "Ibagué", "Santa Marta", "Villavicencio",
];
