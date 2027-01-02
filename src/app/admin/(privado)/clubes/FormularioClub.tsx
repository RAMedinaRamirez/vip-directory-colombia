"use client";

import { startTransition, useActionState, useState } from "react";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import { tiposClub, type DatosClub } from "@/data/clubes";
import { guardarClub } from "./acciones";

/** Formulario del panel para crear un lugar o editar uno existente. */
export default function FormularioClub({ id = "", datos }: { id?: string; datos?: DatosClub }) {
  const [error, enviar, guardando] = useActionState(guardarClub, "");
  const [lugar, setLugar] = useState({ departamento: datos?.departamento ?? "", ciudad: datos?.ciudad ?? "" });
  const pre = `club-${id || "nuevo"}`;
  const campo = (nombre: keyof DatosClub, etiqueta: string, max: number, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`${pre}-${nombre}`} className="etiqueta">{etiqueta}</label>
      <input id={`${pre}-${nombre}`} name={nombre} className="campo" maxLength={max} defaultValue={datos?.[nombre]} {...extra} />
    </div>
  );
  return (
    <form
      // Con `action`, React vaciaría el formulario también cuando hay un error.
      onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => enviar(f)); }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="departamento" value={lugar.departamento} />
      <input type="hidden" name="ciudad" value={lugar.ciudad} />
      {campo("nombre", "Nombre del lugar *", 60, { required: true })}
      <div>
        <label htmlFor={`${pre}-tipo`} className="etiqueta">Tipo *</label>
        <select id={`${pre}-tipo`} name="tipo" className="campo" required defaultValue={datos?.tipo ?? ""}>
          <option value="">Elige uno</option>
          {tiposClub.map((t) => <option key={t.clave} value={t.clave}>{t.texto}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${pre}-desc`} className="etiqueta">Descripción *</label>
        <textarea id={`${pre}-desc`} name="descripcion" rows={4} required maxLength={500} className="campo" placeholder="Cómo es el lugar: ambiente, música, servicios del local" defaultValue={datos?.descripcion} />
        <p className="mt-1 text-sm text-niebla">Solo sobre el lugar. No nombres ni anuncies a personas: cada modelo publica su propio perfil verificado.</p>
      </div>
      <SelectorUbicacion departamento={lugar.departamento} ciudad={lugar.ciudad} idPrefijo={pre} requerido onCambio={(d, c) => setLugar({ departamento: d, ciudad: c })} />
      {campo("direccion", "Dirección *", 120, { required: true })}
      {campo("horario", "Horario", 80, { placeholder: "Jueves a sábado, 8 p. m. a 3 a. m." })}
      {campo("whatsapp", "WhatsApp", 20, { type: "tel" })}
      {campo("telefono", "Otro teléfono", 20, { type: "tel" })}
      {campo("sitio", "Página web", 200, { inputMode: "url", autoCapitalize: "none" })}
      {campo("instagram", "Instagram", 80, { autoCapitalize: "none" })}
      {campo("correo", "Correo público", 120, { type: "email", autoCapitalize: "none" })}
      <div className="sm:col-span-2">
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
        <button type="submit" className="boton" disabled={guardando}>{guardando ? "Guardando…" : id ? "Guardar cambios" : "Publicar lugar"}</button>
      </div>
    </form>
  );
}
