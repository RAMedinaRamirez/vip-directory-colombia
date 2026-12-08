import "server-only";
import { calcularEdad, consentimientos, LIMITES, TIPOS_FOTO, TIPOS_VIDEO } from "@/data/consentimientos";
import { departamentos } from "@/data/colombia";
import { aCentimetros, caracteristicas, categorias, clavesCaracteristicas, medidas, mediosContacto, servicios, type ClaveMedida, type Contacto } from "@/data/catalogo";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type DatosPrivados, type DatosPublicos, type Registro } from "./almacen";
import { cifrar, cifrarTexto, firmaValida, firmar, huella } from "./cifrado";

export class ErrorUsuario extends Error {}

const txt = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

/* Límite de registros por IP (en memoria). */
const porIp = new Map<string, number[]>();
function limitar(ip: string) {
  const ahoraMs = Date.now();
  const lista = (porIp.get(ip) ?? []).filter((t) => ahoraMs - t < 3600_000);
  if (lista.length >= 5) throw new ErrorUsuario("Demasiados registros desde tu conexión. Intenta más tarde.");
  lista.push(ahoraMs);
  porIp.set(ip, lista);
}

/** Crea un borrador vacío para poder subir las fotos antes de completar los datos. */
export async function iniciarBorrador(ip: string, agente: string) {
  limitar(ip);
  const id = nuevoId();
  const vacioPrivado: DatosPrivados = { nombres: "", apellidos: "", nacimiento: "", telefono: "", whatsapp: "", correo: "", pais: "", departamento: "", ciudad: "", tipoDoc: "", numeroDoc: "" };
  const vacioPublico: DatosPublicos = {
    artistico: "(sin completar)", edadPublica: 0, ciudad: "", departamento: "", nacionalidad: "", estatura: null, peso: null,
    cabello: "", ojos: "", caracteristicas: "", descripcion: "", contacto: {}, datosContacto: {},
  };
  await db().insertar("registros", [{
    id, creado: ahora(), estado: "borrador", slug: `borrador-${id}`, perfil: vacioPublico,
    privado_cifrado: cifrarTexto(JSON.stringify(vacioPrivado)), huella_documento: `borrador-${id}`, huella_correo: `borrador-${id}`,
    edad_verificada: false, revisado_en: null, publicado_en: null, motivo: null, ip, user_agent: agente,
  }]);
  await registrarBitacora(id, "borrador_iniciado", `IP ${ip}`);
  return { id, token: firmar(`registro:${id}`) };
}

export async function crearRegistro(cuerpo: Record<string, unknown>, ip: string, agente: string) {
  const existente = cuerpo.id ? await borrador(cuerpo.id, cuerpo.token) : null;
  if (!existente) limitar(ip);
  const p = (cuerpo.personal ?? {}) as Record<string, unknown>;
  const u = (cuerpo.publico ?? {}) as Record<string, unknown>;
  const acept = (cuerpo.aceptados ?? {}) as Record<string, unknown>;

  const privado: DatosPrivados = {
    nombres: txt(p.nombres), apellidos: txt(p.apellidos), nacimiento: txt(p.nacimiento, 10),
    telefono: txt(p.telefono, 30), whatsapp: txt(p.whatsapp, 30),
    telegram: txt(p.telegram, 40).replace(/^https?:\/\/t\.me\//, "").replace(/^@/, ""), correo: txt(p.correo, 160).toLowerCase(),
    pais: txt(p.pais, 40), departamento: txt(p.departamento, 60), ciudad: txt(p.ciudad, 60),
    tipoDoc: txt(p.tipoDoc, 5), numeroDoc: txt(p.numeroDoc, 30).replace(/[\s.]/g, ""),
  };
  const req: Array<keyof DatosPrivados> = ["nombres", "apellidos", "nacimiento", "telefono", "correo", "departamento", "ciudad", "numeroDoc"];
  if (req.some((k) => !privado[k])) throw new ErrorUsuario("Completa todos los campos obligatorios.");
  if (!/^\S+@\S+\.\S+$/.test(privado.correo)) throw new ErrorUsuario("Revisa el correo electrónico.");
  if (!["CC", "CE", "PPT", "PA"].includes(privado.tipoDoc)) throw new ErrorUsuario("Tipo de documento no válido.");
  const edad = calcularEdad(privado.nacimiento);
  if (edad === null || edad < 18 || edad > 100) throw new ErrorUsuario("Solo pueden registrarse personas mayores de 18 años.");
  const dep = departamentos.find((d) => d.nombre === privado.departamento);
  if (!dep) throw new ErrorUsuario("Departamento no válido.");

  if (privado.telegram && !/^[A-Za-z0-9_]{5,32}$/.test(privado.telegram)) throw new ErrorUsuario("Revisa tu usuario de Telegram (5 a 32 letras, números o _).");

  const contacto = Object.fromEntries(mediosContacto.map((m) => [m.clave, (u.contacto as Record<string, unknown> | undefined)?.[m.clave] === true])) as Contacto;
  const atributosCrudos = (u.atributos ?? {}) as Record<string, unknown>;
  const atributos = Object.fromEntries(
    clavesCaracteristicas
      .map((k) => [k, txt(atributosCrudos[k], 40)] as const)
      .filter(([k, v]) => (caracteristicas[k].opciones as readonly string[]).includes(v)),
  );
  const medidasCrudas = (u.medidas ?? {}) as Record<string, unknown>;
  const medidasLimpias = Object.fromEntries(
    (Object.keys(medidas) as ClaveMedida[]).map((k) => [k, txt(medidasCrudas[k], 12)] as const).filter(([, v]) => v),
  );
  const serviciosLimpios = Array.isArray(u.servicios) ? servicios.filter((s) => (u.servicios as unknown[]).includes(s)) : [];
  const categoria = txt(u.categoria, 40);
  if (!(categorias as readonly string[]).includes(categoria)) throw new ErrorUsuario("Elige una categoría.");

  const publico: DatosPublicos = {
    artistico: txt(u.artistico, 40), edadPublica: num(u.edadPublica) ?? 0,
    ciudad: txt(u.ciudad, 60) || privado.ciudad, departamento: privado.departamento,
    nacionalidad: txt(u.nacionalidad, 40), estatura: aCentimetros(txt(u.estatura, 12)), peso: num(txt(u.peso, 12).replace(/[^\d]/g, "")),
    cabello: atributos.colorCabello ?? "", ojos: atributos.ojos ?? "", caracteristicas: "", descripcion: txt(u.descripcion, 600),
    contacto, datosContacto: {}, categoria, atributos, medidas: medidasLimpias, servicios: serviciosLimpios,
  };
  if (contacto.whatsapp) publico.datosContacto.whatsapp = privado.whatsapp || privado.telefono;
  if (contacto.llamadas || contacto.sms) publico.datosContacto.telefono = privado.telefono;
  if (contacto.telegram) publico.datosContacto.telegram = privado.telegram;
  if (contacto.correo) publico.datosContacto.correo = privado.correo;
  if (contacto.telegram && !privado.telegram) throw new ErrorUsuario("Escribe tu usuario de Telegram o desmarca esa opción.");
  if (!publico.artistico || !publico.descripcion || slugify(publico.artistico).length < 2) throw new ErrorUsuario("Completa nombre artístico y descripción.");
  if (publico.edadPublica < 18) throw new ErrorUsuario("La edad pública debe ser de 18 años o más.");
  if (!Object.values(contacto).some(Boolean)) throw new ErrorUsuario("Autoriza al menos un medio de contacto.");
  if (consentimientos.some((c) => typeof acept[c.id] !== "string")) throw new ErrorUsuario("Debes aceptar cada autorización por separado.");

  const huellaDoc = huella(`${privado.tipoDoc}:${privado.numeroDoc}`);
  const previos = await db().buscar("registros", { huella_documento: huellaDoc });
  if (previos.some((r) => r.estado === "pendiente" || r.estado === "aprobado")) {
    throw new ErrorUsuario("Ya hay un registro con este documento. Si necesitas cambios, escríbenos desde Ayuda.");
  }

  const base = slugify(publico.artistico);
  let slug = base;
  for (let i = 2; (await db().buscar("registros", { slug })).length; i++) slug = `${base}-${i}`;

  const id = existente?.id ?? nuevoId();
  const registro: Registro = {
    id, creado: existente?.creado ?? ahora(), estado: "borrador", slug, perfil: publico,
    privado_cifrado: cifrarTexto(JSON.stringify(privado)),
    huella_documento: huellaDoc, huella_correo: huella(privado.correo),
    edad_verificada: false, revisado_en: null, publicado_en: null, motivo: null, ip, user_agent: agente,
  };
  if (existente) {
    const { id: _id, ...cambios } = registro;
    void _id;
    await db().actualizar("registros", id, cambios);
    for (const c of await db().buscar("consentimientos", { registro_id: id })) await db().borrar("consentimientos", c.id);
  } else {
    await db().insertar("registros", [registro]);
  }
  await db().insertar("consentimientos", consentimientos.map((c) => ({
    id: nuevoId(), registro_id: id, clave: c.id, documento: c.doc, version: c.version, texto: c.texto,
    aceptado_cliente: txt(acept[c.id], 60), registrado_en: ahora(), ip, user_agent: agente,
  })));
  await registrarBitacora(id, "registro_creado", `IP ${ip}`);
  return { id, token: firmar(`registro:${id}`) };
}

async function borrador(id: unknown, token: unknown) {
  if (typeof id !== "string" || typeof token !== "string" || !firmaValida(`registro:${id}`, token)) throw new ErrorUsuario("Sesión de registro no válida.");
  const [r] = await db().buscar("registros", { id });
  if (!r || r.estado !== "borrador") throw new ErrorUsuario("Este registro ya fue enviado o no existe.");
  return r;
}

const CLASES_DOC = ["documento_frente", "documento_reverso", "selfie"] as const;

export async function guardarDocumento(form: FormData) {
  const r = await borrador(form.get("id"), form.get("token"));
  const clase = form.get("clase");
  const archivo = form.get("archivo");
  if (!CLASES_DOC.includes(clase as never)) throw new ErrorUsuario("Tipo de documento no válido.");
  if (!(archivo instanceof File) || !TIPOS_FOTO.includes(archivo.type)) throw new ErrorUsuario("Sube una imagen JPG, PNG o WEBP.");
  if (archivo.size > LIMITES.mbDocumento * 1024 * 1024) throw new ErrorUsuario(`La imagen supera ${LIMITES.mbDocumento} MB.`);
  const ruta = `verificacion/${r.id}/${clase}-${nuevoId()}.bin`;
  await db().subirObjeto(ruta, cifrar(Buffer.from(await archivo.arrayBuffer())), "application/octet-stream");
  await db().insertar("archivos", [{ id: nuevoId(), registro_id: r.id, clase: clase as (typeof CLASES_DOC)[number], ruta, mime: archivo.type, tamano: archivo.size, orden: 0, subido: true, cifrado: true, creado: ahora() }]);
}

const extension: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

export async function prepararArchivo(cuerpo: Record<string, unknown>) {
  const r = await borrador(cuerpo.id, cuerpo.token);
  const mime = String(cuerpo.mime);
  const tamano = Number(cuerpo.tamano);
  const esFoto = TIPOS_FOTO.includes(mime);
  const esVideo = TIPOS_VIDEO.includes(mime);
  if (!esFoto && !esVideo) throw new ErrorUsuario("Formato no permitido.");
  if (!(tamano > 0) || tamano > (esFoto ? LIMITES.mbFoto : LIMITES.mbVideo) * 1024 * 1024) throw new ErrorUsuario("El archivo supera el tamaño permitido.");
  const previos = (await db().buscar("archivos", { registro_id: r.id })).filter((a) => a.clase === (esFoto ? "foto" : "video"));
  if (previos.length >= (esFoto ? LIMITES.fotos : LIMITES.videos)) throw new ErrorUsuario("Superaste el número de archivos permitido.");
  const archivoId = nuevoId();
  const ruta = `multimedia/${r.id}/${archivoId}.${extension[mime]}`;
  await db().insertar("archivos", [{ id: archivoId, registro_id: r.id, clase: esFoto ? "foto" : "video", ruta, mime, tamano, orden: Number(cuerpo.orden) || 0, subido: false, cifrado: false, creado: ahora() }]);
  return { archivoId, url: await db().urlSubida(ruta) };
}

export async function confirmarArchivo(cuerpo: Record<string, unknown>) {
  const r = await borrador(cuerpo.id, cuerpo.token);
  const [a] = await db().buscar("archivos", { id: String(cuerpo.archivoId), registro_id: r.id });
  if (!a) throw new ErrorUsuario("Archivo no encontrado.");
  await db().actualizar("archivos", a.id, { subido: true });
}

export async function borrarArchivo(cuerpo: Record<string, unknown>) {
  const r = await borrador(cuerpo.id, cuerpo.token);
  const [a] = await db().buscar("archivos", { id: String(cuerpo.archivoId), registro_id: r.id });
  if (!a || (a.clase !== "foto" && a.clase !== "video")) throw new ErrorUsuario("Archivo no encontrado.");
  await db().borrarObjetos([a.ruta]).catch(() => {});
  await db().borrar("archivos", a.id);
}

export async function enviarRegistro(cuerpo: Record<string, unknown>) {
  const r = await borrador(cuerpo.id, cuerpo.token);
  if (r.slug.startsWith("borrador-")) throw new ErrorUsuario("Completa los datos del registro antes de enviarlo.");
  const todos = await db().buscar("archivos", { registro_id: r.id });
  // Orden elegido por la persona; la portada va de primera.
  const orden = Array.isArray(cuerpo.orden) ? cuerpo.orden.map(String) : [];
  const portada = typeof cuerpo.portada === "string" ? cuerpo.portada : "";
  for (const a of todos) {
    if (a.clase !== "foto" && a.clase !== "video") continue;
    const i = orden.indexOf(a.id);
    const nuevo = a.id === portada && a.clase === "foto" ? -1 : i >= 0 ? i : 999;
    if (nuevo !== a.orden) await db().actualizar("archivos", a.id, { orden: nuevo });
  }
  // Archivos que se empezaron a subir y nunca terminaron.
  const colgados = todos.filter((a) => !a.subido && (a.clase === "foto" || a.clase === "video"));
  if (colgados.length) {
    await db().borrarObjetos(colgados.map((a) => a.ruta)).catch(() => {});
    for (const a of colgados) await db().borrar("archivos", a.id);
  }
  const archivos = todos.filter((a) => a.subido);
  for (const c of CLASES_DOC) if (!archivos.some((a) => a.clase === c)) throw new ErrorUsuario("Faltan imágenes del documento o la selfie.");
  if (!archivos.some((a) => a.clase === "foto")) throw new ErrorUsuario("Sube al menos una fotografía.");
  await db().actualizar("registros", r.id, { estado: "pendiente" });
  await registrarBitacora(r.id, "enviado_a_revision");
}
