"use client";

import { avisarSesion } from "@/lib/useSesion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { calcularEdad, consentimientos } from "@/data/consentimientos";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import { PAIS_PUBLICACION, ciudadValida } from "@/data/colombia";
import { RUTA_REGISTRO_NEGOCIO } from "@/data/tiendas";
import { paises } from "@/data/paises";
import CargadorMultimedia, { type Archivo } from "./CargadorMultimedia";
import CamposPerfil, { Campo, Seccion, perfilVacio, validarPerfil, type FormPerfil } from "./CamposPerfil";
import { api, enviarRegistro, type Envio } from "./subida";
import { guardarReferido, leerReferido } from "@/lib/referido";

const pasos = ["Registro", "Perfil público", "Fotos y videos", "Datos personales y verificación", "Consentimientos"];
const ULTIMO = pasos.length - 1;


export default function Registro() {
  const [paso, setPaso] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  const [personal, setPersonal] = useState({
    nombres: "", apellidos: "", nacimiento: "", telefono: "", whatsapp: "", telegram: "", correo: "",
    pais: "Colombia", paisResidencia: PAIS_PUBLICACION, departamento: "", ciudad: "", tipoDoc: "CC", numeroDoc: "",
  });
  const [docFrente, setDocFrente] = useState<File | null>(null);
  const [docReverso, setDocReverso] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState<Record<string, number>>({});
  const envio = useRef<Envio>({ hechos: new Set() });

  const [publico, setPublico] = useState<FormPerfil>(perfilVacio);

  /* Cuenta: correo + contraseña, verificada con código por correo. */
  const [cuenta, setCuenta] = useState({ correo: "", clave: "", clave2: "", codigo: "", codigoEnviado: false, verificada: false });
  const [smsExigido, setSmsExigido] = useState(true);
  const [telVerificado, setTelVerificado] = useState("");
  const [yaRegistrada, setYaRegistrada] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    guardarReferido(new URLSearchParams(window.location.search).get("ref"));
  }, []);

  useEffect(() => {
    fetch("/api/cuenta/estado", { cache: "no-store" })
      .then((r) => r.json())
      .then((e: { sesion: boolean; correo?: string; correoVerificado?: boolean; registro?: string | null; smsExigido: boolean }) => {
        setSmsExigido(e.smsExigido);
        if (!e.sesion || !e.correo) return;
        if (e.registro && e.registro !== "borrador") { setYaRegistrada(true); return; }
        setCuenta((c) => ({ ...c, correo: e.correo!, codigoEnviado: !e.correoVerificado, verificada: !!e.correoVerificado }));
        if (e.correoVerificado) setPaso(1);
      })
      .catch(() => {});
  }, []);
  const [archivos, setArchivos] = useState<Archivo[]>([]);
  const [aceptados, setAceptados] = useState<Record<string, string>>({});

  const cuantosAceptados = consentimientos.filter((c) => aceptados[c.id]).length;
  const todosAceptados = cuantosAceptados === consentimientos.length;

  /** Marca o desmarca autorizaciones. Las que ya estaban aceptadas conservan su fecha y hora. */
  function aceptar(ids: readonly string[], marcar: boolean) {
    setError("");
    const fecha = new Date().toLocaleString("es-CO", { dateStyle: "short", timeStyle: "medium" });
    setAceptados((s) => {
      const n = { ...s };
      for (const id of ids) {
        if (!marcar) delete n[id];
        else n[id] ??= fecha;
      }
      return n;
    });
  }

  const edad = calcularEdad(personal.nacimiento);
  const hoyMenos18 = (() => {
    const h = new Date();
    return `${h.getFullYear() - 18}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  })();

  function setP<K extends keyof typeof personal>(k: K, v: string) { setPersonal((s) => ({ ...s, [k]: v })); }
  function setC<K extends keyof typeof cuenta>(k: K, v: (typeof cuenta)[K]) { setCuenta((s) => ({ ...s, [k]: v })); }

  async function pasoCuenta(): Promise<string> {
    if (cuenta.verificada) return "";
    if (!cuenta.codigoEnviado) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cuenta.correo.trim())) return "Revisa el correo electrónico.";
      if (cuenta.clave.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
      if (cuenta.clave !== cuenta.clave2) return "Las contraseñas no coinciden.";
      const r = await api<{ correo: string }>("/api/cuenta/crear", { correo: cuenta.correo, clave: cuenta.clave });
      avisarSesion();
      setCuenta((c) => ({ ...c, correo: r.correo, clave: "", clave2: "", codigoEnviado: true }));
      setAviso(`Te enviamos un código de 6 dígitos a ${r.correo}. Revisa también la carpeta de spam.`);
      return "pendiente";
    }
    if (cuenta.codigo.length !== 6) return "Escribe el código de 6 dígitos que te enviamos por correo.";
    await api("/api/cuenta/verificar-correo", { codigo: cuenta.codigo });
    setCuenta((c) => ({ ...c, verificada: true, codigo: "" }));
    setAviso("");
    return "";
  }

  async function reenviarCorreo() {
    setError("");
    try {
      await api("/api/cuenta/codigo-correo", {});
      setAviso(`Te enviamos un código nuevo a ${cuenta.correo}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo reenviar.");
    }
  }

  function validar(): string {
    if (paso === 1) return validarPerfil(publico, personal, smsExigido, telVerificado);
    if (paso === 2) {
      if (archivos.some((a) => !a.remotoId && !a.error)) return "Espera a que terminen de subir tus archivos.";
      if (archivos.some((a) => a.error)) return "Algunos archivos no se subieron: reintenta o elimínalos.";
      if (!archivos.some((a) => a.tipo === "foto" && a.remotoId)) return "Sube al menos una fotografía.";
    }
    if (paso === 3) {
      const req: Array<keyof typeof personal> = ["nombres", "apellidos", "nacimiento", "departamento", "ciudad", "numeroDoc"];
      if (personal.paisResidencia !== PAIS_PUBLICACION) return "Por ahora solo aceptamos registros de personas que viven en Colombia.";
      if (req.some((k) => !personal[k])) return "Completa todos los campos obligatorios.";
      if (!ciudadValida(personal.departamento, personal.ciudad)) return "Elige tu ciudad de residencia de la lista.";
      if (edad === null || edad < 18) return "Solo pueden registrarse personas mayores de 18 años.";
      if (!docFrente || !docReverso || !selfie) return "Sube las dos caras del documento y la foto de tu rostro sosteniendo el documento.";
    }
    if (paso === 4) {
      if (consentimientos.some((c) => !aceptados[c.id])) return "Para enviar tu registro debes aceptar todas las autorizaciones.";
    }
    return "";
  }

  async function enviar() {
    setEnviando(true);
    setError("");
    try {
      await enviarRegistro({
        envio: envio.current,
        datos: { personal, publico, aceptados, referido: leerReferido() },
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

  async function siguiente() {
    if (paso === 0) {
      setError("");
      setOcupado(true);
      try {
        const r = await pasoCuenta();
        if (r === "pendiente") return;
        if (r) return setError(r);
      } catch (e) {
        return setError(e instanceof Error ? e.message : "No se pudo continuar.");
      } finally {
        setOcupado(false);
      }
      setPaso(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const e = validar();
    setError(e);
    if (e) return;
    if (paso === ULTIMO) {
      void enviar();
      return;
    }
    // Propone como residencia la ciudad elegida para el perfil; se puede cambiar.
    if (paso + 1 === 3 && !personal.departamento) setPersonal((s) => ({ ...s, departamento: publico.departamento, ciudad: publico.ciudad }));
    setPaso(paso + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function leerArchivo(set: (v: File | null) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) set(f);
    };
  }

  if (yaRegistrada) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-4xl">Ya tienes un perfil</h1>
        <p className="mt-4 text-niebla">Puedes ver su estado y editar tu perfil público desde tu cuenta.</p>
        <Link href="/mi-perfil" className="boton mt-8 inline-flex">Ir a Mi perfil</Link>
      </div>
    );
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
        <p className="mt-4 text-sm text-niebla">Puedes revisar el estado y editar tu perfil público en <Link href="/mi-perfil" className="text-champagne hover:underline">Mi perfil</Link>. Para retirar tu registro, escríbenos desde <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.</p>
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
          <div className="mx-auto max-w-md space-y-5">
            <p className="leading-relaxed text-niebla">
              Crea tu cuenta para registrar tu perfil y editarlo después. Te enviaremos un código a tu correo para confirmar que es tuyo.
            </p>
            {!cuenta.codigoEnviado ? (
              <>
                <Campo id="cta-correo" etiqueta="Correo electrónico *">
                  <input id="cta-correo" type="email" autoComplete="email" className="campo" value={cuenta.correo} onChange={(e) => setC("correo", e.target.value)} />
                </Campo>
                <Campo id="cta-clave" etiqueta="Contraseña *" ayuda="Mínimo 8 caracteres.">
                  <input id="cta-clave" type="password" autoComplete="new-password" className="campo" value={cuenta.clave} onChange={(e) => setC("clave", e.target.value)} />
                </Campo>
                <Campo id="cta-clave2" etiqueta="Repite la contraseña *">
                  <input id="cta-clave2" type="password" autoComplete="new-password" className="campo" value={cuenta.clave2} onChange={(e) => setC("clave2", e.target.value)} />
                </Campo>
                <p className="text-sm text-niebla">¿Ya tienes cuenta? <Link href="/ingresar" className="text-champagne hover:underline">Ingresa aquí</Link></p>
                <p className="text-sm text-niebla">¿Tienes un sex shop o un club? <Link href={RUTA_REGISTRO_NEGOCIO} className="text-champagne hover:underline">Registra tu negocio sin crear cuenta</Link></p>
              </>
            ) : (
              <>
                <p className="rounded-lg bg-onix px-4 py-3 text-sm">Correo: <span className="text-champagne-claro">{cuenta.correo}</span></p>
                <Campo id="cta-codigo" etiqueta="Código de verificación *">
                  <input id="cta-codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="campo text-center text-2xl tracking-[.5em]" value={cuenta.codigo} onChange={(e) => setC("codigo", e.target.value.replace(/\D/g, ""))} />
                </Campo>
                <div className="flex flex-wrap gap-4 text-sm">
                  <button type="button" className="text-champagne hover:underline" onClick={reenviarCorreo}>Reenviar código</button>
                  <button type="button" className="text-niebla hover:underline" onClick={async () => { await fetch("/api/cuenta/salir", { method: "POST" }); avisarSesion(); setCuenta({ correo: "", clave: "", clave2: "", codigo: "", codigoEnviado: false, verificada: false }); setAviso(""); }}>Usar otro correo</button>
                </div>
              </>
            )}
            {aviso && <p className="text-sm text-emerald-300" role="status">{aviso}</p>}
          </div>
        )}

        {paso === 1 && (
          <CamposPerfil
            publico={publico}
            setPublico={setPublico}
            contactos={personal}
            setContacto={(k, v) => setP(k, v)}
            correo={cuenta.correo}
            smsExigido={smsExigido}
            telVerificado={telVerificado}
            setTelVerificado={setTelVerificado}
          />
        )}

        {paso === 2 && <CargadorMultimedia archivos={archivos} setArchivos={setArchivos} envio={envio} />}

        {paso === 3 && (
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
                {paises.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Campo>
            <SelectorUbicacion
              etiquetaPais="País de residencia"
              pais={personal.paisResidencia}
              onPais={(v) => setP("paisResidencia", v)}
              departamento={personal.departamento} ciudad={personal.ciudad} idPrefijo="reg" requerido onCambio={(d, c) => setPersonal((s) => ({ ...s, departamento: d, ciudad: c }))} />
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

        {paso === 4 && (
          <div className="space-y-3">
            <p className="mb-4 leading-relaxed text-niebla">
              Lee cada autorización. Puedes aceptarlas todas de una vez o una por una. Guardamos evidencia de cada una con la versión del documento, la fecha y la hora.
            </p>
            <label className="flex cursor-pointer gap-4 rounded-xl border border-champagne bg-champagne/10 p-4">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-champagne"
                checked={todosAceptados}
                ref={(el) => { if (el) el.indeterminate = cuantosAceptados > 0 && !todosAceptados; }}
                onChange={(e) => aceptar(consentimientos.map((c) => c.id), e.target.checked)}
              />
              <span>
                <span className="block leading-relaxed font-semibold text-champagne">He leído y acepto todas las autorizaciones</span>
                <span className="mt-1 block text-xs text-niebla" aria-live="polite">{cuantosAceptados} de {consentimientos.length} aceptadas</span>
              </span>
            </label>
            {consentimientos.map((c) => (
              <label key={c.id} className={`flex cursor-pointer gap-4 rounded-xl border p-4 transition ${aceptados[c.id] ? "border-champagne/60 bg-champagne/5" : "border-grafito hover:border-champagne/40"}`}>
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-champagne"
                  checked={!!aceptados[c.id]}
                  onChange={(e) => aceptar([c.id], e.target.checked)}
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
          <button type="button" className="boton-linea" disabled={paso === 0 || (paso === 1 && cuenta.verificada) || enviando} onClick={() => { setError(""); setPaso(paso - 1); }}>
            Atrás
          </button>
          <button type="button" className="boton" disabled={enviando || ocupado} onClick={() => void siguiente()}>
            {paso === ULTIMO ? (enviando ? "Enviando…" : "Enviar a revisión") : paso === 0 && !cuenta.codigoEnviado ? (ocupado ? "Creando…" : "Crear cuenta y enviar código") : paso === 0 && !cuenta.verificada ? "Verificar y continuar" : "Continuar"}
          </button>
        </div>
      </div>
    </div>
  );
}
