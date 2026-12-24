import "server-only";
import { calcularEdad, consentimientos, LIMITES, TIPOS_FOTO, TIPOS_VIDEO } from "@/data/consentimientos";
import { PAIS_PUBLICACION, ciudadValida, departamentos } from "@/data/colombia";
import { aCentimetros, caracteristicas, categorias, clavesCaracteristicas, medidas, mediosContacto, servicios, type ClaveMedida, type Contacto } from "@/data/catalogo";
import { slugify } from "@/lib/slug";
import { ahora, db, nuevoId, registrarBitacora, type Cuenta, type DatosPrivados, type DatosPublicos, type Registro } from "./almacen";
import { cifrar, cifrarTexto, descifrarTexto, firmaValida, firmar, huella } from "./cifrado";
import { exigirCuenta, huellaTelefono, normalizarTelefono } from "./cuentas";
import { smsExigido } from "./mensajes";
import { conservarBeneficios, referenteValido } from "./fundadoras";
import { avisarPendientes } from "./avisosAdmin";

import { ErrorUsuario } from "./errores";
import { nuevaRutaMultimedia, urlsSubida } from "./multimedia";
export { ErrorUsuario };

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

const limpiarTelegram = (v: unknown) => txt(v, 40).replace(/^https?:\/\/t\.me\//, "").replace(/^@/, "");

type Contactos = Pick<DatosPrivados, "telefono" | "whatsapp" | "telegram" | "correo">;

/** Valida el perfil público enviado por el formulario y copia solo los contactos autorizados. */
export function construirPublico(u: Record<string, unknown>, priv: Contactos, ubicacion: { ciudad: string; departamento: string }): DatosPublicos {
  if (priv.telegram && !/^[A-Za-z0-9_]{5,32}$/.test(priv.telegram)) throw new ErrorUsuario("Revisa tu usuario de Telegram (5 a 32 letras, números o _).");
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
  const estaturaTxt = txt(u.estatura, 12);
  const estatura = aCentimetros(estaturaTxt);
  if (estaturaTxt && estatura === null) throw new ErrorUsuario("Escribe la estatura en metros, por ejemplo 1,65.");

  // Ubicación pública: solo de la lista oficial (sin texto libre) y solo en Colombia.
  if (u.pais !== undefined && txt(u.pais, 40) !== PAIS_PUBLICACION) throw new ErrorUsuario("Por ahora solo publicamos perfiles en Colombia.");
  const depPublico = txt(u.departamento, 60) || ubicacion.departamento;
  const ciudadPublica = txt(u.ciudad, 60) || ubicacion.ciudad;
  if (!ciudadValida(depPublico, ciudadPublica)) throw new ErrorUsuario("Elige el departamento y la ciudad de la lista.");

  const publico: DatosPublicos = {
    artistico: txt(u.artistico, 40), edadPublica: num(u.edadPublica) ?? 0,
    ciudad: ciudadPublica, departamento: depPublico,
    nacionalidad: txt(u.nacionalidad, 40), estatura, peso: num(txt(u.peso, 12).replace(/[^\d]/g, "")),
    cabello: atributos.colorCabello ?? "", ojos: atributos.ojos ?? "", caracteristicas: "", descripcion: txt(u.descripcion, 600),
    contacto, datosContacto: {}, categoria, atributos, medidas: medidasLimpias, servicios: serviciosLimpios,
  };
  if (contacto.whatsapp) publico.datosContacto.whatsapp = priv.whatsapp || priv.telefono;
  if (contacto.llamadas || contacto.sms) publico.datosContacto.telefono = priv.telefono;
  if (contacto.telegram) publico.datosContacto.telegram = priv.telegram;
  if (contacto.correo) publico.datosContacto.correo = priv.correo;
  if (contacto.telegram && !priv.telegram) throw new ErrorUsuario("Escribe tu usuario de Telegram o desmarca esa opción.");
  if (!publico.artistico || !publico.descripcion || slugify(publico.artistico).length < 2) throw new ErrorUsuario("Completa nombre artístico y descripción.");
  if (publico.edadPublica < 18) throw new ErrorUsuario("La edad pública debe ser de 18 años o más.");
  if (!Object.values(contacto).some(Boolean)) throw new ErrorUsuario("Autoriza al menos un medio de contacto.");
  return publico;
}

/** El teléfono debe ser el mismo que se verificó por SMS. */
function exigirTelefonoVerificado(cuenta: Cuenta, telefono: string) {
  if (!smsExigido()) return;
  if (!normalizarTelefono(telefono) || cuenta.telefono_huella !== huellaTelefono(telefono)) throw new ErrorUsuario("Verifica tu teléfono con el código por SMS.");
}

/** Crea (o reutiliza) el borrador de la cuenta para poder subir las fotos antes de completar los datos. */
export async function iniciarBorrador(ip: string, agente: string) {
  const cuenta = await exigirCuenta();
  const propios = await db().buscar("registros", { cuenta_id: cuenta.id });
  if (propios.some((r) => r.estado !== "borrador")) throw new ErrorUsuario("Ya tienes un perfil registrado. Puedes editarlo en «Mi perfil».");
  const previo = propios.find((r) => r.estado === "borrador");
  if (previo) return { id: previo.id, token: firmar(`registro:${previo.id}`) };
  limitar(ip);
  const id = nuevoId();
  const vacioPrivado: DatosPrivados = { nombres: "", apellidos: "", nacimiento: "", telefono: "", whatsapp: "", correo: cuenta.correo, pais: "", departamento: "", ciudad: "", tipoDoc: "", numeroDoc: "" };
  const vacioPublico: DatosPublicos = {
    artistico: "(sin completar)", edadPublica: 0, ciudad: "", departamento: "", nacionalidad: "", estatura: null, peso: null,
    cabello: "", ojos: "", caracteristicas: "", descripcion: "", contacto: {}, datosContacto: {},
  };
  await db().insertar("registros", [{
    id, creado: ahora(), estado: "borrador", slug: `borrador-${id}`, perfil: vacioPublico,
    privado_cifrado: cifrarTexto(JSON.stringify(vacioPrivado)), huella_documento: `borrador-${id}`, huella_correo: huella(cuenta.correo),
    edad_verificada: false, revisado_en: null, publicado_en: null, motivo: null, ip, user_agent: agente, cuenta_id: cuenta.id,
  }]);
  await registrarBitacora(id, "borrador_iniciado", `IP ${ip}`);
  return { id, token: firmar(`registro:${id}`) };
}

export async function crearRegistro(cuerpo: Record<string, unknown>, ip: string, agente: string) {
  const cuenta = await exigirCuenta();
  const existente = cuerpo.id ? await borrador(cuerpo.id, cuerpo.token) : null;
  if (existente && existente.cuenta_id && existente.cuenta_id !== cuenta.id) throw new ErrorUsuario("Sesión de registro no válida.");
  if (!existente) limitar(ip);
  const p = (cuerpo.personal ?? {}) as Record<string, unknown>;
  const u = (cuerpo.publico ?? {}) as Record<string, unknown>;
  const acept = (cuerpo.aceptados ?? {}) as Record<string, unknown>;

  const privado: DatosPrivados = {
    nombres: txt(p.nombres), apellidos: txt(p.apellidos), nacimiento: txt(p.nacimiento, 10),
    telefono: normalizarTelefono(p.telefono) || txt(p.telefono, 30), whatsapp: txt(p.whatsapp, 30),
    telegram: limpiarTelegram(p.telegram), correo: cuenta.correo,
    pais: txt(p.pais, 40), paisResidencia: txt(p.paisResidencia, 40) || PAIS_PUBLICACION, departamento: txt(p.departamento, 60), ciudad: txt(p.ciudad, 60),
    tipoDoc: txt(p.tipoDoc, 5), numeroDoc: txt(p.numeroDoc, 30).replace(/[\s.]/g, ""),
  };
  const referidoPor = await referenteValido(cuerpo.referido, cuenta.id);
  if (referidoPor) privado.referidoPor = referidoPor;
  const req: Array<keyof DatosPrivados> = ["nombres", "apellidos", "nacimiento", "telefono", "departamento", "ciudad", "numeroDoc"];
  if (req.some((k) => !privado[k])) throw new ErrorUsuario("Completa todos los campos obligatorios.");
  exigirTelefonoVerificado(cuenta, privado.telefono);
  if (!["CC", "CE", "PPT", "PA"].includes(privado.tipoDoc)) throw new ErrorUsuario("Tipo de documento no válido.");
  const edad = calcularEdad(privado.nacimiento);
  if (edad === null || edad < 18 || edad > 100) throw new ErrorUsuario("Solo pueden registrarse personas mayores de 18 años.");
  const dep = departamentos.find((d) => d.nombre === privado.departamento);
  if (!dep) throw new ErrorUsuario("Departamento no válido.");
  if (privado.paisResidencia !== PAIS_PUBLICACION) throw new ErrorUsuario("Por ahora solo aceptamos registros de personas que viven en Colombia.");
  if (!ciudadValida(privado.departamento, privado.ciudad)) throw new ErrorUsuario("Elige tu ciudad de residencia de la lista.");

  const publico = construirPublico(u, privado, privado);
  if (consentimientos.some((c) => typeof acept[c.id] !== "string")) throw new ErrorUsuario("Para enviar tu registro debes aceptar todas las autorizaciones.");

  const propios = await db().buscar("registros", { cuenta_id: cuenta.id });
  if (propios.some((r) => r.estado !== "borrador" && r.id !== existente?.id)) throw new ErrorUsuario("Ya tienes un perfil registrado. Puedes editarlo en «Mi perfil».");
  const huellaDoc = huella(`${privado.tipoDoc}:${privado.numeroDoc}`);
  const previos = await db().buscar("registros", { huella_documento: huellaDoc });
  if (previos.some((r) => r.estado === "pendiente" || r.estado === "aprobado")) {
    throw new ErrorUsuario("Ya hay un registro con este documento. Si necesitas cambios, escríbenos desde Ayuda.");
  }

  const base = slugify(publico.artistico);
  let slug = base;
  for (let i = 2; (await db().buscar("registros", { slug })).some((r) => r.id !== existente?.id); i++) slug = `${base}-${i}`;

  const id = existente?.id ?? nuevoId();
  const registro: Registro = {
    id, creado: existente?.creado ?? ahora(), estado: "borrador", slug, perfil: publico,
    privado_cifrado: cifrarTexto(JSON.stringify(privado)),
    huella_documento: huellaDoc, huella_correo: huella(privado.correo),
    edad_verificada: false, revisado_en: null, publicado_en: null, motivo: null, ip, user_agent: agente, cuenta_id: cuenta.id,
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
  if (referidoPor) await registrarBitacora(id, "referido", `Llegó con el enlace de ${referidoPor}`);
  return { id, token: firmar(`registro:${id}`) };
}

/* ───────────── Edición del perfil público desde «Mi perfil» ───────────── */

export async function miRegistro(cuentaId: string) {
  const propios = await db().buscar("registros", { cuenta_id: cuentaId });
  return propios.find((r) => r.estado !== "borrador") ?? null;
}

export async function editarPerfil(cuerpo: Record<string, unknown>) {
  const cuenta = await exigirCuenta();
  const r = await miRegistro(cuenta.id);
  if (!r) throw new ErrorUsuario("Aún no tienes un perfil registrado.");
  if (r.estado === "retirado") throw new ErrorUsuario("Tu perfil fue retirado. Escríbenos desde Ayuda.");
  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  const p = (cuerpo.contactos ?? {}) as Record<string, unknown>;
  const nuevos: DatosPrivados = {
    ...privado,
    telefono: normalizarTelefono(p.telefono) || privado.telefono,
    whatsapp: txt(p.whatsapp, 30),
    telegram: limpiarTelegram(p.telegram),
    correo: cuenta.correo,
  };
  if (huellaTelefono(nuevos.telefono) !== huellaTelefono(privado.telefono)) exigirTelefonoVerificado(cuenta, nuevos.telefono);
  const publico = construirPublico((cuerpo.publico ?? {}) as Record<string, unknown>, nuevos, { ciudad: privado.ciudad, departamento: privado.departamento });
  await db().actualizar("registros", r.id, { privado_cifrado: cifrarTexto(JSON.stringify(nuevos)) });
  if (r.estado === "aprobado") {
    // El perfil publicado no cambia hasta que el administrador revise.
    await db().actualizar("registros", r.id, { perfil_pendiente: conservarBeneficios(r.perfil, publico), cambios_en: ahora() });
    await registrarBitacora(r.id, "cambios_enviados");
    await avisarPendientes("cambios");
    return { estado: "cambios_pendientes" };
  }
  // Pendiente o rechazado: se actualiza el registro y vuelve a revisión.
  await db().actualizar("registros", r.id, { perfil: conservarBeneficios(r.perfil, publico), perfil_pendiente: null, cambios_en: ahora(), estado: "pendiente", motivo: null });
  await registrarBitacora(r.id, "perfil_editado_en_revision");
  await avisarPendientes("nuevo");
  return { estado: "pendiente" };
}

/**
 * Edición del perfil público por un administrador. No cambia el estado: un perfil
 * sin aprobar sigue sin publicarse; uno aprobado se actualiza porque el propio admin lo revisó.
 */
export async function editarPerfilAdmin(id: string, cuerpo: Record<string, unknown>, usuarioAdmin: string) {
  const [r] = await db().buscar("registros", { id });
  if (!r || r.estado === "borrador") throw new ErrorUsuario("Registro no encontrado.");
  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  const p = (cuerpo.contactos ?? {}) as Record<string, unknown>;
  const nuevos: DatosPrivados = {
    ...privado,
    telefono: normalizarTelefono(p.telefono) || privado.telefono,
    whatsapp: txt(p.whatsapp, 30),
    telegram: limpiarTelegram(p.telegram),
  };
  const publico = construirPublico((cuerpo.publico ?? {}) as Record<string, unknown>, nuevos, { ciudad: privado.ciudad, departamento: privado.departamento });
  await db().actualizar("registros", r.id, { perfil: conservarBeneficios(r.perfil, publico), privado_cifrado: cifrarTexto(JSON.stringify(nuevos)) });
  await registrarBitacora(r.id, "editado_por_admin", usuarioAdmin);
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
  const ruta = nuevaRutaMultimedia(r.id, archivoId, mime, cuerpo.marca === true);
  await db().insertar("archivos", [{ id: archivoId, registro_id: r.id, clase: esFoto ? "foto" : "video", ruta, mime, tamano, orden: Number(cuerpo.orden) || 0, subido: false, cifrado: false, creado: ahora() }]);
  return { archivoId, ...(await urlsSubida(ruta)) };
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
  await avisarPendientes("nuevo");
}
