"use client";

import Link from "next/link";
import { useState } from "react";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import CargadorMultimedia, { type Archivo } from "./CargadorMultimedia";

const pasos = ["Datos personales", "Verificación", "Perfil público", "Fotos y videos", "Consentimientos"];

const consentimientos = [
  { id: "mayoria", texto: "Declaro bajo gravedad de juramento que soy mayor de 18 años.", doc: "Declaración de mayoría de edad", version: "v1.0" },
  { id: "datos", texto: "Autorizo el tratamiento de mis datos personales conforme a la Ley 1581 de 2012 y la Política de privacidad.", doc: "Política de tratamiento de datos", version: "v1.0" },
  { id: "fotos", texto: "Autorizo la publicación de las fotografías que apruebe en mi perfil.", doc: "Autorización de publicación de fotografías", version: "v1.0" },
  { id: "videos", texto: "Autorizo la publicación de los videos que apruebe en mi perfil.", doc: "Autorización de publicación de videos", version: "v1.0" },
  { id: "terminos", texto: "Acepto los Términos y condiciones del directorio.", doc: "Términos y condiciones", version: "v1.0" },
  { id: "voluntaria", texto: "Declaro que participo de forma libre y voluntaria, sin presión de terceros, y que puedo retirar mi perfil cuando quiera.", doc: "Declaración de participación voluntaria", version: "v1.0" },
];

type EstadoVerif = "pendiente" | "procesando" | "aprobada" | "rechazada";

function calcularEdad(fecha: string): number | null {
  if (!fecha) return null;
  const [a, m, d] = fecha.split("-").map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - a;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
  return edad;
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
    nombres: "", apellidos: "", nacimiento: "", telefono: "", whatsapp: "", correo: "",
    pais: "Colombia", departamento: "", ciudad: "", tipoDoc: "CC", numeroDoc: "",
  });
  const [docFrente, setDocFrente] = useState<string>("");
  const [docReverso, setDocReverso] = useState<string>("");
  const [selfie, setSelfie] = useState<string>("");
  const [verif, setVerif] = useState<EstadoVerif>("pendiente");

  const [publico, setPublico] = useState({
    artistico: "", edadPublica: "", ciudad: "", nacionalidad: "Colombiana", estatura: "", peso: "",
    cabello: "", ojos: "", caracteristicas: "", descripcion: "",
    contactoWhatsapp: true, contactoTelefono: false, contactoCorreo: false,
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
      const req: Array<keyof typeof personal> = ["nombres", "apellidos", "nacimiento", "telefono", "correo", "departamento", "ciudad", "numeroDoc"];
      if (req.some((k) => !personal[k])) return "Completa todos los campos obligatorios.";
      if (edad === null || edad < 18) return "Solo pueden registrarse personas mayores de 18 años.";
      if (!/^\S+@\S+\.\S+$/.test(personal.correo)) return "Revisa el correo electrónico.";
    }
    if (paso === 1) {
      if (!docFrente || !docReverso || !selfie) return "Sube las dos caras del documento y la verificación facial.";
      if (verif !== "aprobada") return "Inicia la verificación y espera el resultado.";
    }
    if (paso === 2) {
      if (!publico.artistico || !publico.edadPublica || !publico.descripcion) return "Completa nombre artístico, edad pública y descripción.";
      if (Number(publico.edadPublica) < 18) return "La edad pública debe ser de 18 años o más.";
      if (!publico.contactoWhatsapp && !publico.contactoTelefono && !publico.contactoCorreo) return "Autoriza al menos un medio de contacto.";
    }
    if (paso === 3) {
      if (!archivos.some((a) => a.tipo === "foto" && a.progreso === 100)) return "Sube al menos una fotografía.";
      if (archivos.some((a) => a.progreso < 100)) return "Espera a que terminen las cargas.";
    }
    if (paso === 4) {
      if (consentimientos.some((c) => !aceptados[c.id])) return "Debes aceptar cada autorización por separado.";
    }
    return "";
  }

  function siguiente() {
    const e = validar();
    setError(e);
    if (e) return;
    if (paso === 4) {
      setEnviado(true);
    } else {
      setPaso(paso + 1);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function verificar() {
    // En producción: sesión con el proveedor KYC (documento + prueba de vida). Webhook actualiza el estado.
    setVerif("procesando");
    setTimeout(() => setVerif(edad !== null && edad >= 18 ? "aprobada" : "rechazada"), 2200);
  }

  function leerArchivo(set: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) { set(f.name); setVerif("pendiente"); }
    };
  }

  if (enviado) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-16 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/simbolo-gema.svg" alt="" className="mx-auto h-16 w-16" />
        <h1 className="mt-6 font-display text-5xl">Perfil en revisión</h1>
        <p className="mt-5 text-lg leading-relaxed text-niebla">
          Gracias, {publico.artistico}. Tu identidad fue verificada y tus archivos están privados mientras moderación revisa que cumplan las
          políticas. Te avisaremos por correo cuando tu perfil esté publicado.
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
        <p className="mt-4 text-xs text-niebla">Prototipo: no se envió ni guardó ningún dato.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/ingresar" className="boton">Ir a mi panel</Link>
          <Link href="/" className="boton-linea">Volver al inicio</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Publicar perfil · gratis</p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">{pasos[paso]}</h1>

      {/* Progreso */}
      <ol className="mt-8 grid grid-cols-5 gap-2" aria-label="Pasos del registro">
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
            <Campo id="tel" etiqueta="Teléfono *"><input id="tel" type="tel" inputMode="tel" className="campo" placeholder="+57 300 000 0000" value={personal.telefono} onChange={(e) => setP("telefono", e.target.value)} /></Campo>
            <Campo id="wa" etiqueta="WhatsApp"><input id="wa" type="tel" inputMode="tel" className="campo" placeholder="+57 300 000 0000" value={personal.whatsapp} onChange={(e) => setP("whatsapp", e.target.value)} /></Campo>
            <div className="sm:col-span-2">
              <Campo id="correo" etiqueta="Correo electrónico *"><input id="correo" type="email" autoComplete="email" className="campo" value={personal.correo} onChange={(e) => setP("correo", e.target.value)} /></Campo>
            </div>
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
          </div>
        )}

        {paso === 1 && (
          <div className="space-y-6">
            <p className="leading-relaxed text-niebla">
              Un proveedor especializado compara tu documento con una verificación facial para confirmar tu identidad y que eres mayor de edad.
              Los documentos se guardan cifrados y nunca se muestran en el perfil.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { id: "frente", t: "Documento · frente", v: docFrente, set: setDocFrente, cap: "environment" },
                { id: "reverso", t: "Documento · reverso", v: docReverso, set: setDocReverso, cap: "environment" },
                { id: "selfie", t: "Verificación facial", v: selfie, set: setSelfie, cap: "user" },
              ].map((x) => (
                <label key={x.id} htmlFor={x.id} className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-center transition ${x.v ? "border-champagne bg-champagne/5" : "border-grafito hover:border-champagne/60"}`}>
                  <span className="font-label text-sm text-champagne-claro">{x.t}</span>
                  <span className="text-xs break-all text-niebla">{x.v || "Toca para tomar o subir foto"}</span>
                  <input id={x.id} type="file" accept="image/*" capture={x.cap as "user" | "environment"} className="sr-only" onChange={leerArchivo(x.set)} />
                </label>
              ))}
            </div>
            <div className="flex flex-col gap-4 rounded-xl border border-grafito bg-onix p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-label text-xs tracking-widest text-niebla uppercase">Estado de verificación</p>
                <p className={`mt-1 font-display text-2xl ${verif === "aprobada" ? "text-champagne" : verif === "rechazada" ? "text-red-300" : ""}`}>
                  {{ pendiente: "Pendiente", procesando: "Verificando…", aprobada: "Identidad y mayoría de edad verificadas", rechazada: "No fue posible verificar" }[verif]}
                </p>
                <ul className="mt-2 space-y-0.5 text-xs text-niebla">
                  <li>{verif === "aprobada" ? "✓" : "○"} Documento válido</li>
                  <li>{verif === "aprobada" ? "✓" : "○"} Coincidencia facial y prueba de vida</li>
                  <li>{verif === "aprobada" ? "✓" : "○"} Mayor de 18 años</li>
                </ul>
              </div>
              <button type="button" className="boton shrink-0" disabled={!docFrente || !docReverso || !selfie || verif === "procesando" || verif === "aprobada"} onClick={verificar}>
                {verif === "aprobada" ? "Verificada" : "Iniciar verificación"}
              </button>
            </div>
            <p className="text-xs text-niebla">Simulado: aún no hay proveedor de verificación conectado.</p>
          </div>
        )}

        {paso === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="art" etiqueta="Nombre artístico *" ayuda={publico.artistico ? `Tu dirección: /modelos/${publico.artistico.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}` : "Así te verán en el directorio."}>
              <input id="art" className="campo" value={publico.artistico} onChange={(e) => setPub("artistico", e.target.value)} />
            </Campo>
            <Campo id="edadp" etiqueta="Edad pública *"><input id="edadp" type="number" min={18} className="campo" value={publico.edadPublica} onChange={(e) => setPub("edadPublica", e.target.value)} /></Campo>
            <Campo id="ciup" etiqueta="Ciudad que se muestra"><input id="ciup" className="campo" placeholder={personal.ciudad} value={publico.ciudad} onChange={(e) => setPub("ciudad", e.target.value)} /></Campo>
            <Campo id="nacp" etiqueta="Nacionalidad"><input id="nacp" className="campo" value={publico.nacionalidad} onChange={(e) => setPub("nacionalidad", e.target.value)} /></Campo>
            <Campo id="estp" etiqueta="Estatura (cm)"><input id="estp" type="number" className="campo" value={publico.estatura} onChange={(e) => setPub("estatura", e.target.value)} /></Campo>
            <Campo id="pesop" etiqueta="Peso (kg, opcional)"><input id="pesop" type="number" className="campo" value={publico.peso} onChange={(e) => setPub("peso", e.target.value)} /></Campo>
            <Campo id="cabp" etiqueta="Color de cabello"><input id="cabp" className="campo" value={publico.cabello} onChange={(e) => setPub("cabello", e.target.value)} /></Campo>
            <Campo id="ojop" etiqueta="Color de ojos"><input id="ojop" className="campo" value={publico.ojos} onChange={(e) => setPub("ojos", e.target.value)} /></Campo>
            <div className="sm:col-span-2">
              <Campo id="carp" etiqueta="Características (opcional)"><input id="carp" className="campo" placeholder="Ej.: tatuaje pequeño, idiomas, aficiones" value={publico.caracteristicas} onChange={(e) => setPub("caracteristicas", e.target.value)} /></Campo>
            </div>
            <div className="sm:col-span-2">
              <Campo id="desp" etiqueta="Descripción personal *" ayuda={`${publico.descripcion.length}/600 · Sin datos de contacto ni contenido explícito.`}>
                <textarea id="desp" rows={5} maxLength={600} className="campo" value={publico.descripcion} onChange={(e) => setPub("descripcion", e.target.value)} />
              </Campo>
            </div>
            <fieldset className="sm:col-span-2">
              <legend className="etiqueta">Medios de contacto autorizados *</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                {([["contactoWhatsapp", "WhatsApp"], ["contactoTelefono", "Teléfono"], ["contactoCorreo", "Correo"]] as const).map(([k, t]) => (
                  <label key={k} className="flex min-h-11 items-center gap-2">
                    <input type="checkbox" className="h-5 w-5 accent-champagne" checked={publico[k]} onChange={(e) => setPub(k, e.target.checked)} /> {t}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {paso === 3 && <CargadorMultimedia archivos={archivos} setArchivos={setArchivos} />}

        {paso === 4 && (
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

        {error && <p role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-grafito pt-6 sm:flex-row sm:justify-between">
          <button type="button" className="boton-linea" disabled={paso === 0} onClick={() => { setError(""); setPaso(paso - 1); }}>
            Atrás
          </button>
          <button type="button" className="boton" onClick={siguiente}>
            {paso === 4 ? "Enviar a revisión" : "Continuar"}
          </button>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-niebla">¿Ya tienes cuenta? <Link href="/ingresar" className="text-champagne hover:underline">Ingresa aquí</Link></p>
    </div>
  );
}
