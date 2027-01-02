import "server-only";
import type { FotoNegocio } from "@/data/negocios";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, esModoLocal, exigirConfiguracion } from "./config";
import { firmar } from "./cifrado";
import { rutasRelacionadas } from "@/lib/medios";
import type { DatosClub } from "@/data/clubes";
import type { DatosTienda } from "@/data/tiendas";
import type { ClaveCaracteristica, ClaveMedida, DatosContacto } from "@/data/catalogo";

/* ───────────── Tipos de las tablas (ver supabase/esquema.sql) ───────────── */

export type EstadoRegistro = "borrador" | "pendiente" | "aprobado" | "rechazado" | "retirado";

export interface DatosPublicos {
  artistico: string;
  edadPublica: number;
  ciudad: string;
  departamento: string;
  nacionalidad: string;
  estatura: number | null;
  peso: number | null;
  cabello: string;
  ojos: string;
  caracteristicas: string;
  descripcion: string;
  /** Registros antiguos usan { telefono }; ver normalizarContacto. */
  contacto: Partial<Record<string, boolean>>;
  /** Solo los medios autorizados, copiados de los datos privados. */
  datosContacto: DatosContacto;
  categoria?: string;
  atributos?: Partial<Record<ClaveCaracteristica, string>>;
  medidas?: Partial<Record<ClaveMedida, string>>;
  servicios?: string[];
  /** Una de las primeras perfiles aprobadas (oferta Fundadoras). Lo asigna el servidor, nunca el formulario. */
  fundadora?: boolean;
  /** Premium gratis hasta esta fecha (Fundadoras y referidos). Lo asigna el servidor. */
  premiumHasta?: string;
  /** VIP hasta esta fecha (pagado con créditos). Lo asigna el servidor. */
  vipHasta?: string;
  /** Tarjeta en los primeros lugares de la portada hasta esta fecha. Lo asigna el servidor. */
  portadaHasta?: string;
  /** Estado (círculo en la portada) visible hasta esta fecha. Lo asigna el servidor. */
  estadoHasta?: string;
  /** Saldo de créditos publicitarios en COP. Lo asigna el servidor. */
  creditos?: number;
}

export interface DatosPrivados {
  nombres: string;
  apellidos: string;
  nacimiento: string;
  telefono: string;
  whatsapp: string;
  telegram?: string;
  correo: string;
  pais: string;
  /** País donde vive. Por ahora solo se aceptan registros en Colombia. */
  paisResidencia?: string;
  departamento: string;
  ciudad: string;
  tipoDoc: string;
  numeroDoc: string;
  /** Slug del perfil que la refirió (programa de referidos). */
  referidoPor?: string;
}

export interface Registro {
  id: string;
  creado: string;
  estado: EstadoRegistro;
  slug: string;
  perfil: DatosPublicos;
  privado_cifrado: string;
  huella_documento: string;
  huella_correo: string;
  edad_verificada: boolean;
  revisado_en: string | null;
  publicado_en: string | null;
  motivo: string | null;
  ip: string | null;
  user_agent: string | null;
  /** Cuenta de la modelo dueña del registro. */
  cuenta_id?: string | null;
  /** Cambios del perfil público que esperan revisión del administrador. */
  perfil_pendiente?: DatosPublicos | null;
  cambios_en?: string | null;
  /** La modelo decide si recibe reseñas. Solo `false` las apaga. */
  acepta_resenas?: boolean;
}

export interface Cuenta {
  id: string;
  creado: string;
  correo: string;
  clave_hash: string;
  correo_verificado: boolean;
  /** Huella del último teléfono verificado por SMS. */
  telefono_huella: string | null;
  ultimo_ingreso: string | null;
}

export interface Administrador {
  id: string;
  creado: string;
  /** Se guarda en minúsculas para que el ingreso no distinga mayúsculas. */
  usuario: string;
  clave_hash: string;
  correo: string | null;
  recibe_avisos: boolean;
  activo: boolean;
  debe_cambiar_clave: boolean;
  ultimo_ingreso: string | null;
}

export interface Codigo {
  id: string;
  creado: string;
  cuenta_id: string;
  canal: "correo" | "sms";
  /** Teléfono o correo de destino, cifrado. */
  destino_cifrado: string;
  codigo_hash: string;
  expira: string;
  intentos: number;
  usado: boolean;
}

export type ClaseArchivo = "documento_frente" | "documento_reverso" | "selfie" | "foto" | "video";

export interface Archivo {
  id: string;
  registro_id: string;
  clase: ClaseArchivo;
  ruta: string;
  mime: string;
  tamano: number;
  orden: number;
  subido: boolean;
  cifrado: boolean;
  creado: string;
  /** Foto o video nuevo de un perfil publicado: oculto al público hasta que el administrador lo apruebe. */
  pendiente?: boolean;
}

export interface Consentimiento {
  id: string;
  registro_id: string;
  clave: string;
  documento: string;
  version: string;
  texto: string;
  aceptado_cliente: string;
  registrado_en: string;
  ip: string | null;
  user_agent: string | null;
}

export interface Reporte {
  id: string;
  creado: string;
  slug: string;
  motivo: string;
  detalle: string;
  contacto: string;
  atendido: boolean;
  ip: string | null;
}

export type EstadoRecarga = "pendiente" | "confirmada" | "rechazada";

/** Recarga de saldo por transferencia Bre-B: la modelo sube el comprobante y el administrador la confirma. */
export interface Recarga {
  id: string;
  creado: string;
  registro_id: string;
  monto: number;
  referencia: string;
  banco: string;
  /** Comprobante cifrado en el almacenamiento privado. */
  comprobante_ruta: string;
  comprobante_mime: string;
  estado: EstadoRecarga;
  revisado_en: string | null;
  motivo: string | null;
}

export type EstadoResena = "pendiente" | "aprobada" | "rechazada";

/** Reseña de un cliente sobre un perfil. Solo se publica cuando el administrador la aprueba. */
export interface Resena {
  id: string;
  creado: string;
  registro_id: string;
  /** Nombre o apodo que el cliente eligió mostrar. */
  autor: string;
  calificacion: number;
  texto: string;
  estado: EstadoResena;
  revisado_en: string | null;
  ip: string | null;
  /** Cliente registrado que la escribió. */
  cliente_id?: string | null;
}

/** Cliente que se registró (alias y correo) para poder escribir reseñas. */
export interface Cliente {
  id: string;
  creado: string;
  alias: string;
  correo_huella: string;
  correo_cifrado: string;
  /** Prueba de la autorización de datos: versión aceptada (la fecha es `creado`). */
  version_privacidad: string;
  ip: string | null;
}

/** Código enviado al correo de un cliente. La cuenta de cliente solo se crea cuando lo confirma. */
export interface CodigoCliente {
  id: string;
  creado: string;
  /** Día UTC (AAAA-MM-DD), para contar los envíos del día. */
  dia: string;
  correo_huella: string;
  codigo_hash: string;
  expira: string;
  intentos: number;
  usado: boolean;
  ip: string | null;
}

export interface Bitacora {
  id: string;
  creado: string;
  registro_id: string | null;
  accion: string;
  detalle: string;
}

export type EstadoTienda = "pendiente" | "aprobado" | "rechazado" | "retirado";

/** Sex shop. Es una tienda, no una persona: vive aparte de `registros` y no tiene fotos, solo un logo opcional. */
export interface Tienda {
  id: string;
  creado: string;
  estado: EstadoTienda;
  slug: string;
  datos: DatosTienda;
  /** ContactoNegocio cifrado. Nunca se publica. */
  contacto_cifrado: string;
  consentimientos: Array<{ clave: string; documento: string; version: string; texto: string; registrado_en: string }>;
  logo_ruta: string | null;
  logo_mime: string | null;
  /** Fotos del negocio, sin personas. Solo se ven las aprobadas. */
  fotos: FotoNegocio[];
  revisado_en: string | null;
  revisado_por: string | null;
  publicado_en: string | null;
  motivo: string | null;
  ip: string | null;
  user_agent: string | null;
}

/** Quién registró el negocio (tienda o club). El correo es opcional y no se verifica. */
export interface ContactoNegocio {
  nombre: string;
  correo: string;
}

export type EstadoClub = "pendiente" | "publicado" | "oculto";

/** Club o reservado. Es un establecimiento: no tiene fotos ni perfiles de personas. */
export interface Club {
  id: string;
  creado: string;
  estado: EstadoClub;
  slug: string;
  datos: DatosClub;
  /** Usuario del administrador, o «formulario» si llegó por el registro público. */
  creado_por: string;
  /** Solo los que llegan por el registro público. */
  contacto_cifrado: string | null;
  consentimientos: Tienda["consentimientos"];
  logo_ruta: string | null;
  logo_mime: string | null;
  /** Fotos del negocio, sin personas. Solo se ven las aprobadas. */
  fotos: FotoNegocio[];
  ip: string | null;
  user_agent: string | null;
}

interface Tablas {
  registros: Registro;
  archivos: Archivo;
  consentimientos: Consentimiento;
  reportes: Reporte;
  bitacora: Bitacora;
  cuentas: Cuenta;
  codigos: Codigo;
  administradores: Administrador;
  recargas: Recarga;
  resenas: Resena;
  clientes: Cliente;
  codigos_clientes: CodigoCliente;
  tiendas: Tienda;
  clubes: Club;
}
type NombreTabla = keyof Tablas;

/* ───────────── Controladores ───────────── */

interface Controlador {
  insertar<T extends NombreTabla>(tabla: T, filas: Tablas[T][]): Promise<void>;
  actualizar<T extends NombreTabla>(tabla: T, id: string, cambios: Partial<Tablas[T]>): Promise<void>;
  buscar<T extends NombreTabla>(tabla: T, filtros?: Partial<Tablas[T]>, orden?: { campo: keyof Tablas[T]; desc?: boolean }): Promise<Tablas[T][]>;
  borrar<T extends NombreTabla>(tabla: T, id: string): Promise<void>;
  subirObjeto(ruta: string, datos: Buffer, mime: string): Promise<void>;
  descargarObjeto(ruta: string): Promise<Buffer>;
  /** Borra también la miniatura, el original y las demás versiones de cada archivo, si existen. */
  borrarObjetos(rutas: string[]): Promise<void>;
  /** Lee un objeto como respuesta HTTP, completo o por partes (Range, para videos). */
  leerObjeto(ruta: string, rango?: string | null): Promise<Response>;
  /** URL a la que el navegador hace PUT con el archivo (subida directa, sin pasar por el servidor). */
  urlSubida(ruta: string, reemplazar?: boolean): Promise<string>;
  /** URL temporal de lectura. */
  urlLectura(ruta: string, segundos: number): Promise<string>;
}

let supa: SupabaseClient | null = null;
function cliente() {
  if (!supa) supa = createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return supa;
}

function revisar(error: { message: string } | null, que: string) {
  if (error) throw new Error(`${que}: ${error.message}`);
}

const supabase: Controlador = {
  async insertar(tabla, filas) {
    const { error } = await cliente().from(tabla).insert(filas);
    revisar(error, `insertar ${tabla}`);
  },
  async actualizar(tabla, id, cambios) {
    const { error } = await cliente().from(tabla).update(cambios as never).eq("id", id);
    revisar(error, `actualizar ${tabla}`);
  },
  async buscar(tabla, filtros = {}, orden) {
    let q = cliente().from(tabla).select("*");
    for (const [k, v] of Object.entries(filtros)) q = q.eq(k, v as string);
    if (orden) q = q.order(String(orden.campo), { ascending: !orden.desc });
    const { data, error } = await q.limit(1000);
    revisar(error, `buscar ${tabla}`);
    return (data ?? []) as never;
  },
  async borrar(tabla, id) {
    const { error } = await cliente().from(tabla).delete().eq("id", id);
    revisar(error, `borrar ${tabla}`);
  },
  async subirObjeto(ruta, datos, mime) {
    const { error } = await cliente().storage.from(config.bucket).upload(ruta, datos, { contentType: mime, upsert: false });
    revisar(error, "subir archivo");
  },
  async descargarObjeto(ruta) {
    const { data, error } = await cliente().storage.from(config.bucket).download(ruta);
    revisar(error, "descargar archivo");
    return Buffer.from(await data!.arrayBuffer());
  },
  async borrarObjetos(rutas) {
    if (!rutas.length) return;
    const { error } = await cliente().storage.from(config.bucket).remove(rutas.flatMap(rutasRelacionadas));
    revisar(error, "borrar archivos");
  },
  leerObjeto(ruta, rango) {
    const clave = config.supabaseServiceKey;
    return fetch(`${config.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${config.bucket}/${ruta.split("/").map(encodeURIComponent).join("/")}`, {
      headers: { apikey: clave, Authorization: `Bearer ${clave}`, ...(rango ? { Range: rango } : {}) },
      cache: "no-store",
    });
  },
  async urlSubida(ruta, reemplazar = false) {
    const { data, error } = await cliente().storage.from(config.bucket).createSignedUploadUrl(ruta, { upsert: reemplazar });
    revisar(error, "preparar subida");
    return data!.signedUrl;
  },
  async urlLectura(ruta, segundos) {
    const { data, error } = await cliente().storage.from(config.bucket).createSignedUrl(ruta, segundos);
    revisar(error, "firmar lectura");
    return data!.signedUrl;
  },
};

/* Modo local: archivos JSON y carpeta en disco. Solo para desarrollo. */
const dirLocal = path.join(process.cwd(), ".datos-locales");
const archivoDb = path.join(dirLocal, "db.json");
type DbLocal = { [K in NombreTabla]: Tablas[K][] };
let cola: Promise<unknown> = Promise.resolve();

async function leerDb(): Promise<DbLocal> {
  try {
    return { tiendas: [], clubes: [], cuentas: [], codigos: [], recargas: [], resenas: [], clientes: [], codigos_clientes: [], administradores: [], ...JSON.parse(await readFile(archivoDb, "utf8")) };
  } catch {
    return { tiendas: [], clubes: [], registros: [], archivos: [], consentimientos: [], reportes: [], bitacora: [], cuentas: [], codigos: [], recargas: [], resenas: [], clientes: [], codigos_clientes: [], administradores: [] };
  }
}
function conDb<R>(fn: (db: DbLocal) => R | Promise<R>, guardar: boolean): Promise<R> {
  const p = cola.then(async () => {
    const db = await leerDb();
    const r = await fn(db);
    if (guardar) {
      await mkdir(dirLocal, { recursive: true });
      await writeFile(archivoDb, JSON.stringify(db, null, 2));
    }
    return r;
  });
  cola = p.catch(() => undefined);
  return p;
}
function rutaLocal(ruta: string) {
  const r = path.normalize(ruta).replace(/^(\.\.(\/|\\|$))+/, "");
  return path.join(dirLocal, "objetos", r);
}

const local: Controlador = {
  insertar: (tabla, filas) => conDb((db) => { (db[tabla] as unknown[]).push(...filas); }, true),
  actualizar: (tabla, id, cambios) =>
    conDb((db) => {
      const f = (db[tabla] as Array<{ id: string }>).find((x) => x.id === id);
      if (f) Object.assign(f, cambios);
    }, true),
  buscar: (tabla, filtros = {}, orden) =>
    conDb((db) => {
      let filas = (db[tabla] as unknown as Array<Record<string, unknown>>).filter((f) => Object.entries(filtros).every(([k, v]) => f[k] === v));
      if (orden) {
        const c = String(orden.campo);
        filas = [...filas].sort((a, b) => (String(a[c]) < String(b[c]) ? -1 : 1) * (orden.desc ? -1 : 1));
      }
      return filas as never;
    }, false),
  borrar: (tabla, id) => conDb((db) => { (db as Record<string, Array<{ id: string }>>)[tabla] = (db[tabla] as Array<{ id: string }>).filter((x) => x.id !== id); }, true),
  async subirObjeto(ruta, datos) {
    const r = rutaLocal(ruta);
    await mkdir(path.dirname(r), { recursive: true });
    await writeFile(r, datos);
  },
  descargarObjeto: (ruta) => readFile(rutaLocal(ruta)),
  async borrarObjetos(rutas) {
    await Promise.all(rutas.flatMap(rutasRelacionadas).map((r) => rm(rutaLocal(r), { force: true })));
  },
  async leerObjeto(ruta, rango) {
    const datos = await readFile(rutaLocal(ruta)).catch(() => null);
    if (!datos) return new Response(null, { status: 404 });
    const m = /^bytes=(\d+)-(\d*)$/.exec(rango ?? "");
    if (!m) return new Response(new Uint8Array(datos), { headers: { "Content-Length": String(datos.length) } });
    const desde = Number(m[1]);
    const hasta = Math.min(m[2] ? Number(m[2]) : Infinity, datos.length - 1);
    if (desde > hasta) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${datos.length}` } });
    return new Response(new Uint8Array(datos.subarray(desde, hasta + 1)), {
      status: 206,
      headers: { "Content-Length": String(hasta - desde + 1), "Content-Range": `bytes ${desde}-${hasta}/${datos.length}` },
    });
  },
  async urlSubida(ruta) {
    const exp = String(Date.now() + 2 * 3600_000);
    return `/api/local/objeto?ruta=${encodeURIComponent(ruta)}&exp=${exp}&firma=${firmar(`subir:${ruta}:${exp}`)}`;
  },
  async urlLectura(ruta, segundos) {
    const exp = String(Date.now() + segundos * 1000);
    return `/api/local/objeto?ruta=${encodeURIComponent(ruta)}&exp=${exp}&firma=${firmar(`leer:${ruta}:${exp}`)}`;
  },
};

export function db(): Controlador {
  exigirConfiguracion();
  return esModoLocal() ? local : supabase;
}

export const nuevoId = () => randomUUID();
export const ahora = () => new Date().toISOString();

export async function registrarBitacora(registro_id: string | null, accion: string, detalle = "") {
  await db().insertar("bitacora", [{ id: nuevoId(), creado: ahora(), registro_id, accion, detalle }]);
}
