import "server-only";
import { connection } from "next/server";
import { perfiles as ejemplos, type Perfil } from "@/data/perfiles";
import { ciudadOficial } from "@/data/colombia";
import { categorias, normalizarContacto, type Categoria } from "@/data/catalogo";
import { db, type Archivo, type Registro } from "./almacen";
import { config } from "./config";
import { tieneMarca } from "@/lib/medios";

const vigente = (fecha?: string) => Boolean(fecha && Date.parse(fecha) > Date.now());

function tono(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

function aPerfil(r: Registro, archivos: Archivo[]): Perfil {
  const propios = archivos.filter((a) => a.registro_id === r.id && a.subido && !a.pendiente && (a.clase === "foto" || a.clase === "video")).sort((a, b) => a.orden - b.orden);
  const medios = propios.map((a) => {
    const marca = tieneMarca(a.ruta);
    // La dirección cambia cuando se pone la marca, para que el navegador no use la copia anterior.
    return { url: `/api/medios/${a.id}${marca ? "?m=1" : ""}`, mini: marca ? `/api/medios/${a.id}?m=1&v=mini` : undefined, marca, tipo: a.clase as "foto" | "video" };
  });
  const principal = medios.find((m) => m.tipo === "foto");
  const u = r.perfil;
  return {
    slug: r.slug,
    nombre: u.artistico,
    edad: u.edadPublica,
    ciudad: ciudadOficial(u.departamento, u.ciudad),
    departamento: u.departamento,
    nacionalidad: u.nacionalidad,
    estatura: u.estatura ?? 0,
    cabello: u.cabello,
    ojos: u.ojos,
    plan: vigente(u.vipHasta) ? "vip" : vigente(u.premiumHasta) ? "premium" : "gratuito",
    estado: Boolean(vigente(u.estadoHasta)),
    portada: Boolean(vigente(u.portadaHasta)),
    fundadora: u.fundadora === true,
    verificado: r.edad_verificada,
    fotos: medios.filter((m) => m.tipo === "foto").length,
    videos: medios.filter((m) => m.tipo === "video").length,
    publicado: (r.publicado_en ?? r.creado).slice(0, 10),
    descripcion: u.descripcion,
    idiomas: [],
    contacto: normalizarContacto(u.contacto),
    categoria: (categorias as readonly string[]).includes(u.categoria ?? "") ? (u.categoria as Categoria) : "Escorts",
    atributos: { ...(u.cabello ? { colorCabello: u.cabello } : {}), ...(u.ojos ? { ojos: u.ojos } : {}), ...u.atributos },
    medidas: u.medidas,
    servicios: u.servicios ?? [],
    peso: u.peso,
    tono: tono(r.slug),
    foto: principal?.url,
    fotoMini: principal?.mini,
    fotoMarcada: principal?.marca,
    medios,
    caracteristicas: u.caracteristicas,
    datosContacto: u.datosContacto,
  };
}

/** Perfiles publicados (solo aprobados por el administrador). */
export async function perfilesPublicos(): Promise<Perfil[]> {
  await connection();
  if (config.vistaPrevia) return ejemplos;
  const registros = await db().buscar("registros", { estado: "aprobado" }, { campo: "publicado_en", desc: true });
  const archivos = registros.length ? (await Promise.all(registros.map((r) => db().buscar("archivos", { registro_id: r.id })))).flat() : [];
  const reales = registros.filter((r) => r.edad_verificada).map((r) => aPerfil(r, archivos));
  return config.mostrarEjemplos ? [...reales, ...ejemplos] : reales;
}

export async function perfilPublico(slug: string): Promise<Perfil | undefined> {
  return (await perfilesPublicos()).find((p) => p.slug === slug);
}
