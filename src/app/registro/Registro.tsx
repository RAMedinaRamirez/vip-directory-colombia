"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { calcularEdad, consentimientos } from "@/data/consentimientos";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import { aCentimetros, caracteristicas, categorias, clavesCaracteristicas, medidas, mediosContacto, servicios, type ClaveCaracteristica, type ClaveMedida, type Contacto } from "@/data/catalogo";
import CargadorMultimedia, { type Archivo } from "./CargadorMultimedia";
import { enviarRegistro, type Envio } from "./subida";

const pasos = ["Perfil público", "Fotos y videos", "Datos personales y verificación", "Consentimientos"];
const ULTIMO = pasos.length - 1;


function Seccion({ titulo, children, ayuda }: { titulo: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <fieldset className="border-t border-grafito pt-6 sm:col-span-2">
      <legend className="pr-3 font-label text-sm tracking-widest text-champagne uppercase">{titulo}</legend>
      {ayuda && <p className="mb-4 text-sm text-niebla">{ayuda}</p>}
      {children}
    </fieldset>
  );
}

function Interruptor({ activo, texto, onCambio }: { activo: boolean; texto: string; onCambio: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onCambio(!activo)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-grafito px-4 text-left text-sm transition hover:border-champagne/50"
    >
      <span>{texto}</span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${activo ? "bg-champagne" : "bg-grafito"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-marfil transition-all ${activo ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function Campo({ id, etiqueta, children, ayuda }: { id: string; etiqueta: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <div>
      <label htmlFor={id} className="etiqueta">{etiqueta}</label>
      {children}
      {ayuda && <p className="mt-1 text-xs text-niebla">{ayuda}</p>}
    </div>
  );
}

export default function Registro() {
  const [paso, setPaso] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  const [personal, setPersonal] = useState({
    nombres: "", apellidos: "", nacimiento: "", telefono: "", whatsapp: "", telegram: "", correo: "",
    pais: "Colombia", departamento: "", ciudad: "", tipoDoc: "CC", numeroDoc: "",
  });
  const [docFrente, setDocFrente] = useState<File | null>(null);
  const [docReverso, setDocReverso] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState<Record<string, number>>({});
  const envio = useRef<Envio>({ hechos: new Set() });

  const [publico, setPublico] = useState({
    categoria: "", artistico: "", edadPublica: "", ciudad: "", nacionalidad: "Colombiana", estatura: "", peso: "",
    descripcion: "",
    atributos: {} as Partial<Record<ClaveCaracteristica, string>>,
    medidas: { tallaPantalon: "", tallaBrasier: "" } as Record<ClaveMedida, string>,
    servicios: [] as string[],
    contacto: { whatsapp: true, llamadas: false, sms: false, telegram: false, correo: false } as Contacto,
  });
  const [archivos, setArchivos] = useState<Archivo[]>([]);
  const [aceptados, setAceptados] = useState<Record<string, string>>({});

  const edad = calcularEdad(personal.nacimiento);
  const hoyMenos18 = (() => {
    const h = new Date();
    return `${h.getFullYear() - 18}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  })();

  function setP<K extends keyof typeof personal>(k: K, v: string) { setPersonal((s) => ({ ...s, [k]: v })); }
  function setPub<K extends keyof typeof publico>(k: K, v: (typeof publico)[K]) { setPublico((s) => ({ ...s, [k]: v })); }

  function validar(): string {
    if (paso === 0) {
      if (!publico.categoria) return "Elige una categoría.";
      if (!publico.artistico || !publico.edadPublica || !publico.descripcion) return "Completa nombre artístico, edad pública y descripción.";
      if (Number(publico.edadPublica) < 18) return "La edad pública debe ser de 18 años o más.";
      if (publico.estatura && aCentimetros(publico.estatura) === null) return "Escribe la estatura en metros, por ejemplo 1,65.";
      if (!Object.values(publico.contacto).some(Boolean)) return "Marca al menos un medio de contacto.";
      if (!personal.telefono || !personal.correo) return "Escribe tu teléfono y tu correo electrónico.";
      if (!/^\S+@\S+\.\S+$/.test(personal.correo)) return "Revisa el correo electrónico.";
      const tg = personal.telegram.replace(/^@/, "");
      if (publico.contacto.telegram && !tg) return "Escribe tu usuario de Telegram o desmarca esa opción.";
      if (tg && !/^[A-Za-z0-9_]{5,32}$/.test(tg)) return "Revisa tu usuario de Telegram (5 a 32 letras, números o _).";
    }
    if (paso === 1) {
      if (archivos.some((a) => !a.remotoId && !a.error)) return "Espera a que terminen de subir tus archivos.";
      if (archivos.some((a) => a.error)) return "Algunos archivos no se subieron: reintenta o elimínalos.";
      if (!archivos.some((a) => a.tipo === "foto" && a.remotoId)) return "Sube al menos una fotografía.";
    }
    if (paso === 2) {
      const req: Array<keyof typeof personal> = ["nombres", "apellidos", "nacimiento", "departamento", "ciudad", "numeroDoc"];
      if (req.some((k) => !personal[k])) return "Completa todos los campos obligatorios.";
      if (edad === null || edad < 18) return "Solo pueden registrarse personas mayores de 18 años.";
      if (!docFrente || !docReverso || !selfie) return "Sube las dos caras del documento y la foto de tu rostro sosteniendo el documento.";
    }
    if (paso === 3) {
      if (consentimientos.some((c) => !aceptados[c.id])) return "Debes aceptar cada autorización por separado.";
    }
    return "";
  }

  async function enviar() {
    setEnviando(true);
    setError("");
    try {
      await enviarRegistro({
        envio: envio.current,
        datos: { personal, publico, aceptados },
        documentos: [
          { clase: "documento_frente", file: docFrente! },
          { clase: "documento_reverso", file: docReverso! },
          { clase: "selfie", file: selfie! },
        ],
        archivos,
        alAvanzar: (k, p) => setProgreso((s) => ({ ...s, [k]: p })),
      });
      setEnviado(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  function siguiente() {
    const e = validar();
    setError(e);
    if (e) return;
    if (paso === ULTIMO) {
      void enviar();
      return;
    }
    setPaso(paso + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function leerArchivo(set: (v: File | null) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) set(f);
    };
  }

  if (enviado) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-16 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/simbolo-gema.svg" alt="" className="mx-auto h-16 w-16" />
        <h1 className="mt-6 font-display text-5xl">Perfil en revisión</h1>
        <p className="mt-5 text-lg leading-relaxed text-niebla">
          Gracias, {publico.artistico}. Recibimos tu registro. Tus documentos y archivos están guardados en privado mientras nuestro equipo
          comprueba tu identidad, tu mayoría de edad y que el contenido cumpla las políticas. Nada se publica antes de esa revisión.
        </p>
        <div className="mt-8 rounded-2xl border border-grafito bg-carbon p-6 text-left">
          <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Evidencia de consentimientos registrada</h2>
          <ul className="mt-4 divide-y divide-grafito text-sm">
            {consentimientos.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>{c.doc} <span className="text-niebla">({c.version})</span></span>
                <span className="text-niebla tabular-nums">{aceptados[c.id]}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-sm text-niebla">Si quieres cambiar algo o retirar tu registro, escríbenos desde <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="boton">Volver al inicio</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Publicar perfil · gratis</p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">{pasos[paso]}</h1>

      {/* Progreso */}
      <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Pasos del registro">
        {pasos.map((p, i) => (
          <li key={p} aria-current={i === paso ? "step" : undefined}>
            <div className={`h-1 rounded-full ${i <= paso ? "bg-champagne" : "bg-grafito"}`} />
            <span className={`mt-2 hidden font-label text-xs tracking-wide sm:block ${i === paso ? "text-champagne" : "text-niebla"}`}>
              {i + 1}. {p}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-niebla sm:hidden">Paso {paso + 1} de {pasos.length}</p>

      <div className="mt-8 rounded-2xl border border-grafito bg-carbon/60 p-5 sm:p-8">
        {paso === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="sm:col-span-2">
              <legend className="etiqueta">Categoría *</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {categorias.map((c) => (
                  <label key={c} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 text-center text-sm transition ${publico.categoria === c ? "border-champagne bg-champagne/10 text-champagne-claro" : "border-grafito hover:border-champagne/50"}`}>
                    <input type="radio" name="categoria" value={c} className="sr-only" checked={publico.categoria === c} onChange={() => setPub("categoria", c)} />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
            <Campo id="art" etiqueta="Nombre artístico *" ayuda={publico.artistico ? `Tu dirección: /modelos/${publico.artistico.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}` : "Así te verán en el directorio."}>
              <input id="art" className="campo" value={publico.artistico} onChange={(e) => setPub("artistico", e.target.value)} />
            </Campo>
            <Campo id="edadp" etiqueta="Edad pública *"><input id="edadp" type="number" min={18} className="campo" value={publico.edadPublica} onChange={(e) => setPub("edadPublica", e.target.value)} /></Campo>
            <Campo id="ciup" etiqueta="Ciudad que se muestra" ayuda="Si la dejas vacía, usamos la ciudad de tus datos personales."><input id="ciup" className="campo" value={publico.ciudad} onChange={(e) => setPub("ciudad", e.target.value)} /></Campo>
            <Campo id="nacp" etiqueta="Nacionalidad"><input id="nacp" className="campo" value={publico.nacionalidad} onChange={(e) => setPub("nacionalidad", e.target.value)} /></Campo>

            <Seccion titulo="Características físicas">
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="estp" etiqueta="Estatura"><input id="estp" inputMode="decimal" className="campo" placeholder="Ej. 1,65 m" value={publico.estatura} onChange={(e) => setPub("estatura", e.target.value)} /></Campo>
                <Campo id="pesop" etiqueta="Peso"><input id="pesop" inputMode="numeric" className="campo" placeholder="Ej. 55 kg" value={publico.peso} onChange={(e) => setPub("peso", e.target.value)} /></Campo>
                {(Object.keys(medidas) as ClaveMedida[]).map((k) => (
                  <Campo key={k} id={`med-${k}`} etiqueta={medidas[k]}>
                    <input id={`med-${k}`} className="campo" maxLength={12} value={publico.medidas[k]} onChange={(e) => setPub("medidas", { ...publico.medidas, [k]: e.target.value })} />
                  </Campo>
                ))}
                {clavesCaracteristicas.map((k) => (
                  <Campo key={k} id={`car-${k}`} etiqueta={caracteristicas[k].etiqueta}>
                    <select id={`car-${k}`} className="campo" value={publico.atributos[k] ?? ""} onChange={(e) => setPub("atributos", { ...publico.atributos, [k]: e.target.value })}>
                      <option value="">Selecciona</option>
                      {caracteristicas[k].opciones.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </Campo>
                ))}
              </div>
            </Seccion>

            <Seccion titulo="Servicios" ayuda="Activa solo lo que quieres mostrar en tu perfil.">
              <div className="grid gap-2 sm:grid-cols-2">
                {servicios.map((x) => (
                  <Interruptor
                    key={x}
                    texto={x}
                    activo={publico.servicios.includes(x)}
                    onCambio={(v) => setPub("servicios", v ? [...publico.servicios, x] : publico.servicios.filter((y) => y !== x))}
                  />
                ))}
              </div>
            </Seccion>

            <div className="sm:col-span-2">
              <Campo id="desp" etiqueta="Descripción personal *" ayuda={`${publico.descripcion.length}/600 · Sin datos de contacto.`}>
                <textarea id="desp" rows={5} maxLength={600} className="campo" value={publico.descripcion} onChange={(e) => setPub("descripcion", e.target.value)} />
              </Campo>
            </div>

            <Seccion titulo="Medios de contacto" ayuda="Marca cómo quieres que te contacten. Solo se muestran en tu perfil los medios que marques.">
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {mediosContacto.map((m) => (
                  <label key={m.clave} className="flex min-h-11 items-center gap-2">
                    <input type="checkbox" className="h-5 w-5 accent-champagne" checked={publico.contacto[m.clave]} onChange={(e) => setPub("contacto", { ...publico.contacto, [m.clave]: e.target.checked })} /> {m.texto}
                  </label>
                ))}
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Campo id="tel" etiqueta="Teléfono *" ayuda="Para llamadas y mensajes de texto."><input id="tel" type="tel" inputMode="tel" autoComplete="tel" className="campo" placeholder="+57 300 000 0000" value={personal.telefono} onChange={(e) => setP("telefono", e.target.value)} /></Campo>
                <Campo id="wa" etiqueta="WhatsApp" ayuda="Déjalo vacío si es el mismo teléfono."><input id="wa" type="tel" inputMode="tel" className="campo" placeholder="+57 300 000 0000" value={personal.whatsapp} onChange={(e) => setP("whatsapp", e.target.value)} /></Campo>
                <Campo id="tg" etiqueta={publico.contacto.telegram ? "Usuario de Telegram *" : "Usuario de Telegram"}><input id="tg" className="campo" placeholder="@usuario" autoCapitalize="none" value={personal.telegram} onChange={(e) => setP("telegram", e.target.value)} /></Campo>
                <Campo id="correo" etiqueta="Correo electrónico *" ayuda="También lo usamos para avisarte del resultado de la revisión."><input id="correo" type="email" autoComplete="email" className="campo" value={personal.correo} onChange={(e) => setP("correo", e.target.value)} /></Campo>
              </div>
            </Seccion>
          </div>
        )}

        {paso === 1 && <CargadorMultimedia archivos={archivos} setArchivos={setArchivos} envio={envio} />}

        {paso === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <p className="flex gap-2 text-sm text-niebla sm:col-span-2">
              <span className="text-champagne">🔒</span> Estos datos son privados. Nunca aparecen en tu perfil público.
            </p>
            <Campo id="nombres" etiqueta="Nombres *"><input id="nombres" className="campo" autoComplete="given-name" value={personal.nombres} onChange={(e) => setP("nombres", e.target.value)} /></Campo>
            <Campo id="apellidos" etiqueta="Apellidos *"><input id="apellidos" className="campo" autoComplete="family-name" value={personal.apellidos} onChange={(e) => setP("apellidos", e.target.value)} /></Campo>
            <Campo id="nac" etiqueta="Fecha de nacimiento *" ayuda={edad !== null ? (edad >= 18 ? `${edad} años` : "Debes ser mayor de 18 años") : undefined}>
              <input id="nac" type="date" max={hoyMenos18} className="campo" value={personal.nacimiento} onChange={(e) => setP("nacimiento", e.target.value)} />
            </Campo>
            <Campo id="pais" etiqueta="País de nacimiento">
              <select id="pais" className="campo" value={personal.pais} onChange={(e) => setP("pais", e.target.value)}>
                {["Colombia", "Venezuela", "Ecuador", "Perú", "Argentina", "Brasil", "Otro"].map((p) => <option key={p}>{p}</option>)}
              </select>
            </Campo>
            <SelectorUbicacion departamento={personal.departamento} ciudad={personal.ciudad} idPrefijo="reg" requerido onCambio={(d, c) => setPersonal((s) => ({ ...s, departamento: d, ciudad: c }))} />
            <Campo id="tdoc" etiqueta="Tipo de documento *">
              <select id="tdoc" className="campo" value={personal.tipoDoc} onChange={(e) => setP("tipoDoc", e.target.value)}>
                <option value="CC">Cédula de ciudadanía</option>
                <option value="CE">Cédula de extranjería</option>
                <option value="PPT">Permiso por Protección Temporal</option>
                <option value="PA">Pasaporte</option>
              </select>
            </Campo>
            <Campo id="ndoc" etiqueta="Número de documento *"><input id="ndoc" inputMode="numeric" className="campo" value={personal.numeroDoc} onChange={(e) => setP("numeroDoc", e.target.value)} /></Campo>
            <Seccion titulo="Verificación de identidad">
              <div className="space-y-6">
            <p className="leading-relaxed text-niebla">
              Para proteger a todas las personas del directorio, comprobamos tu identidad y que eres mayor de edad antes de publicar. Toma una
              foto de las dos caras de tu documento y una foto de tu rostro sosteniendo el documento. Se guardan cifradas, solo las ve el equipo
              de revisión y nunca aparecen en tu perfil.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { id: "frente", t: "Documento · frente", v: docFrente, set: setDocFrente, cap: "environment" },
                { id: "reverso", t: "Documento · reverso", v: docReverso, set: setDocReverso, cap: "environment" },
                { id: "selfie", t: "Tu rostro con el documento", v: selfie, set: setSelfie, cap: "user" },
              ].map((x) => (
                <label key={x.id} htmlFor={x.id} className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-center transition ${x.v ? "border-champagne bg-champagne/5" : "border-grafito hover:border-champagne/60"}`}>
                  <span className="font-label text-sm text-champagne-claro">{x.t}</span>
                  <span className="text-xs break-all text-niebla">{x.v ? `✓ ${x.v.name}` : "Toca para tomar o subir foto"}</span>
                  <input id={x.id} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture={x.cap as "user" | "environment"} className="sr-only" onChange={leerArchivo(x.set)} />
                </label>
              ))}
            </div>
            <div className="rounded-xl border border-grafito bg-onix p-5">
              <p className="font-label text-xs tracking-widest text-niebla uppercase">Cómo revisamos</p>
              <ul className="mt-2 space-y-1 text-sm text-niebla">
                <li>○ El documento es legible y vigente</li>
                <li>○ Tu rostro coincide con la foto del documento</li>
                <li>○ La fecha de nacimiento confirma que tienes 18 años o más</li>
              </ul>
              <p className="mt-3 text-xs text-niebla">Si algo no se ve bien, te pediremos otra foto. Sin esta revisión tu perfil no se publica.</p>
            </div>
              </div>
            </Seccion>
          </div>
        )}

        {paso === 3 && (
          <div className="space-y-3">
            <p className="mb-4 leading-relaxed text-niebla">
              Cada autorización es independiente. Guardamos evidencia de cada una con la versión del documento, la fecha y la hora.
            </p>
            {consentimientos.map((c) => (
              <label key={c.id} className={`flex cursor-pointer gap-4 rounded-xl border p-4 transition ${aceptados[c.id] ? "border-champagne/60 bg-champagne/5" : "border-grafito hover:border-champagne/40"}`}>
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-champagne"
                  checked={!!aceptados[c.id]}
                  onChange={(e) =>
                    setAceptados((s) => {
                      const n = { ...s };
                      if (e.target.checked) n[c.id] = new Date().toLocaleString("es-CO", { dateStyle: "short", timeStyle: "medium" });
                      else delete n[c.id];
                      return n;
                    })
                  }
                />
                <span>
                  <span className="block leading-relaxed">{c.texto}</span>
                  <span className="mt-1 block text-xs text-niebla">
                    {c.doc} · {c.version}
                    {aceptados[c.id] && <> · aceptado el {aceptados[c.id]}</>}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}

        {enviando && (
          <div className="mt-6 rounded-xl border border-grafito bg-onix p-4 text-sm" aria-live="polite">
            <p className="font-label text-xs tracking-widest text-champagne uppercase">Enviando de forma segura…</p>
            <ul className="mt-2 space-y-1 text-niebla">
              {[["documento_frente", "Documento · frente"], ["documento_reverso", "Documento · reverso"], ["selfie", "Rostro con documento"], ...archivos.filter((a) => !a.remotoId).map((a) => [a.id, a.nombre])].map(([k, t]) => (
                <li key={k} className="flex justify-between gap-3"><span className="truncate">{t}</span><span className="tabular-nums">{progreso[k] ?? 0} %</span></li>
              ))}
            </ul>
          </div>
        )}

        {error && <p role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-grafito pt-6 sm:flex-row sm:justify-between">
          <button type="button" className="boton-linea" disabled={paso === 0 || enviando} onClick={() => { setError(""); setPaso(paso - 1); }}>
            Atrás
          </button>
          <button type="button" className="boton" disabled={enviando} onClick={siguiente}>
            {paso === ULTIMO ? (enviando ? "Enviando…" : "Enviar a revisión") : "Continuar"}
          </button>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-niebla">¿Ya tienes cuenta? <Link href="/ingresar" className="text-champagne hover:underline">Ingresa aquí</Link></p>
    </div>
  );
}
