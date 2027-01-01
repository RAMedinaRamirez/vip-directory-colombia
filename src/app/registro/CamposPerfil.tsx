"use client";

import Link from "next/link";
import { useState } from "react";
import { aCentimetros, caracteristicas, CATEGORIA_TIENDA, categoriasPersona, clavesCaracteristicas, medidas, mediosContacto, servicios, type ClaveCaracteristica, type ClaveMedida, type Contacto } from "@/data/catalogo";
import { normalizarTelefono } from "@/lib/telefono";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import { RUTA_REGISTRO_TIENDA } from "@/data/tiendas";
import { PAIS_PUBLICACION, ciudadValida } from "@/data/colombia";
import { api } from "./subida";

export function Seccion({ titulo, children, ayuda }: { titulo: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <fieldset className="border-t border-grafito pt-6 sm:col-span-2">
      <legend className="pr-3 font-label text-sm tracking-widest text-champagne uppercase">{titulo}</legend>
      {ayuda && <p className="mb-4 text-sm text-niebla">{ayuda}</p>}
      {children}
    </fieldset>
  );
}

export function Interruptor({ activo, texto, onCambio }: { activo: boolean; texto: string; onCambio: (v: boolean) => void }) {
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

export function Campo({ id, etiqueta, children, ayuda }: { id: string; etiqueta: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <div>
      <label htmlFor={id} className="etiqueta">{etiqueta}</label>
      {children}
      {ayuda && <p className="mt-1 text-xs text-niebla">{ayuda}</p>}
    </div>
  );
}

export interface FormPerfil {
  categoria: string;
  artistico: string;
  edadPublica: string;
  /** Lugar donde se publica el perfil: siempre de las listas, nunca texto libre. */
  pais: string;
  departamento: string;
  ciudad: string;
  nacionalidad: string;
  estatura: string;
  peso: string;
  descripcion: string;
  atributos: Partial<Record<ClaveCaracteristica, string>>;
  medidas: Record<ClaveMedida, string>;
  servicios: string[];
  contacto: Contacto;
}

export interface FormContactos {
  telefono: string;
  whatsapp: string;
  telegram: string;
}

export const perfilVacio = (): FormPerfil => ({
  categoria: "", artistico: "", edadPublica: "", pais: PAIS_PUBLICACION, departamento: "", ciudad: "", nacionalidad: "Colombiana", estatura: "", peso: "", descripcion: "",
  atributos: {}, medidas: { tallaPantalon: "", tallaBrasier: "" }, servicios: [],
  contacto: { whatsapp: true, llamadas: false, sms: false, telegram: false, correo: false },
});

export function validarPerfil(publico: FormPerfil, c: FormContactos, smsExigido: boolean, telVerificado: string): string {
  if (!categoriasPersona.includes(publico.categoria)) return "Elige una categoría.";
  if (!publico.artistico || !publico.edadPublica || !publico.descripcion) return "Completa nombre artístico, edad pública y descripción.";
  if (Number(publico.edadPublica) < 18) return "La edad pública debe ser de 18 años o más.";
  if (publico.pais !== PAIS_PUBLICACION) return "Por ahora solo publicamos perfiles en Colombia.";
  if (!publico.departamento || !ciudadValida(publico.departamento, publico.ciudad)) return "Elige el departamento y la ciudad donde se publicará tu perfil.";
  if (publico.estatura && aCentimetros(publico.estatura) === null) return "Escribe la estatura en metros, por ejemplo 1,65.";
  if (!Object.values(publico.contacto).some(Boolean)) return "Marca al menos un medio de contacto.";
  if (!normalizarTelefono(c.telefono)) return "Escribe un celular válido, por ejemplo 300 123 4567.";
  if (smsExigido && normalizarTelefono(c.telefono) !== telVerificado) return "Verifica tu teléfono con el código que te enviamos por SMS.";
  const tg = c.telegram.replace(/^@/, "");
  if (publico.contacto.telegram && !tg) return "Escribe tu usuario de Telegram o desmarca esa opción.";
  if (tg && !/^[A-Za-z0-9_]{5,32}$/.test(tg)) return "Revisa tu usuario de Telegram (5 a 32 letras, números o _).";
  return "";
}

/** Envío y comprobación del código por SMS. */
function VerificarTelefono({ telefono, verificado, onVerificado }: { telefono: string; verificado: string; onVerificado: (tel: string) => void }) {
  const [enviadoA, setEnviadoA] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [msg, setMsg] = useState("");
  const tel = normalizarTelefono(telefono);
  const listo = !!tel && tel === verificado;

  async function enviar() {
    setMsg("");
    if (!tel) return setMsg("Escribe un celular válido, por ejemplo 300 123 4567.");
    setCargando(true);
    try {
      await api("/api/cuenta/codigo-sms", { telefono: tel });
      setEnviadoA(tel);
      setCodigo("");
      setMsg(`Te enviamos un código por SMS al ${tel}.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo enviar el SMS.");
    } finally {
      setCargando(false);
    }
  }

  async function comprobar() {
    setMsg("");
    setCargando(true);
    try {
      const r = await api<{ telefono: string }>("/api/cuenta/verificar-sms", { codigo });
      onVerificado(r.telefono);
      setEnviadoA("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo verificar.");
    } finally {
      setCargando(false);
    }
  }

  if (listo) return <p className="mt-2 text-sm text-emerald-300">✓ Teléfono verificado</p>;
  return (
    <div className="mt-2 space-y-2">
      {enviadoA === tel && tel ? (
        <div className="flex gap-2">
          <input aria-label="Código del SMS" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="campo" placeholder="Código de 6 dígitos" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
          <button type="button" className="boton shrink-0 px-4" disabled={cargando || codigo.length !== 6} onClick={comprobar}>Verificar</button>
        </div>
      ) : null}
      <button type="button" className="text-sm text-champagne hover:underline disabled:opacity-50" disabled={cargando} onClick={enviar}>
        {enviadoA === tel && tel ? "Reenviar código" : "Enviar código por SMS"}
      </button>
      {msg && <p className="text-xs text-niebla" role="status">{msg}</p>}
    </div>
  );
}

type Props = {
  publico: FormPerfil;
  setPublico: React.Dispatch<React.SetStateAction<FormPerfil>>;
  contactos: FormContactos;
  setContacto: (k: keyof FormContactos, v: string) => void;
  correo: string;
  smsExigido: boolean;
  telVerificado: string;
  setTelVerificado: (v: string) => void;
};

export default function CamposPerfil({ publico, setPublico, contactos, setContacto, correo, smsExigido, telVerificado, setTelVerificado }: Props) {
  function setPub<K extends keyof FormPerfil>(k: K, v: FormPerfil[K]) { setPublico((s) => ({ ...s, [k]: v })); }
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <fieldset className="sm:col-span-2">
        <legend className="etiqueta">Categoría *</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {categoriasPersona.map((c) => (
            <label key={c} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 text-center text-sm transition ${publico.categoria === c ? "border-champagne bg-champagne/10 text-champagne-claro" : "border-grafito hover:border-champagne/50"}`}>
              <input type="radio" name="categoria" value={c} className="sr-only" checked={publico.categoria === c} onChange={() => setPub("categoria", c)} />
              {c}
            </label>
          ))}
          <Link href={RUTA_REGISTRO_TIENDA} className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-dashed border-grafito px-3 text-center text-sm transition hover:border-champagne/50">
            {CATEGORIA_TIENDA}
            <span className="text-xs text-champagne">Registro de tiendas</span>
          </Link>
        </div>
      </fieldset>
      <Campo id="art" etiqueta="Nombre artístico *" ayuda="Así te verán en el directorio.">
        <input id="art" className="campo" maxLength={40} value={publico.artistico} onChange={(e) => setPub("artistico", e.target.value)} />
      </Campo>
      <Campo id="edadp" etiqueta="Edad pública *"><input id="edadp" type="number" min={18} className="campo" value={publico.edadPublica} onChange={(e) => setPub("edadPublica", e.target.value)} /></Campo>
      <SelectorUbicacion
        idPrefijo="pub"
        requerido
        etiquetaPais="País donde se publica tu perfil"
        pais={publico.pais}
        onPais={(v) => setPub("pais", v)}
        departamento={publico.departamento}
        ciudad={publico.ciudad}
        onCambio={(d, c) => setPublico((s) => ({ ...s, departamento: d, ciudad: c }))}
      />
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
            <Interruptor key={x} texto={x} activo={publico.servicios.includes(x)} onCambio={(v) => setPub("servicios", v ? [...publico.servicios, x] : publico.servicios.filter((y) => y !== x))} />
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
          <div>
            <Campo id="tel" etiqueta="Celular *" ayuda="Para llamadas y mensajes de texto.">
              <input id="tel" type="tel" inputMode="tel" autoComplete="tel" className="campo" placeholder="300 123 4567" value={contactos.telefono} onChange={(e) => setContacto("telefono", e.target.value)} />
            </Campo>
            {smsExigido && <VerificarTelefono telefono={contactos.telefono} verificado={telVerificado} onVerificado={setTelVerificado} />}
          </div>
          <Campo id="wa" etiqueta="WhatsApp" ayuda="Déjalo vacío si es el mismo celular."><input id="wa" type="tel" inputMode="tel" className="campo" placeholder="300 123 4567" value={contactos.whatsapp} onChange={(e) => setContacto("whatsapp", e.target.value)} /></Campo>
          <Campo id="tg" etiqueta={publico.contacto.telegram ? "Usuario de Telegram *" : "Usuario de Telegram"}><input id="tg" className="campo" placeholder="@usuario" autoCapitalize="none" value={contactos.telegram} onChange={(e) => setContacto("telegram", e.target.value)} /></Campo>
          <Campo id="correo" etiqueta="Correo electrónico" ayuda="Es el correo de tu cuenta; no se puede cambiar aquí.">
            <input id="correo" type="email" className="campo cursor-not-allowed opacity-70" value={correo} readOnly aria-readonly="true" />
          </Campo>
        </div>
      </Seccion>
    </div>
  );
}
