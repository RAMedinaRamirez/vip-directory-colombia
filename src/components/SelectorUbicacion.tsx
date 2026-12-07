"use client";

import { departamentos } from "@/data/colombia";

/** Selector dependiente: departamento → municipios (carga dinámica). */
export default function SelectorUbicacion({
  departamento,
  ciudad,
  onCambio,
  idPrefijo = "ubic",
  requerido = false,
}: {
  departamento: string;
  ciudad: string;
  onCambio: (departamento: string, ciudad: string) => void;
  idPrefijo?: string;
  requerido?: boolean;
}) {
  const dep = departamentos.find((d) => d.nombre === departamento);
  return (
    <>
      <div>
        <label htmlFor={`${idPrefijo}-dep`} className="etiqueta">Departamento</label>
        <select
          id={`${idPrefijo}-dep`}
          className="campo"
          value={departamento}
          required={requerido}
          onChange={(e) => onCambio(e.target.value, "")}
        >
          <option value="">{requerido ? "Elige uno" : "Todos"}</option>
          {departamentos.map((d) => (
            <option key={d.slug} value={d.nombre}>{d.nombre}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefijo}-ciu`} className="etiqueta">Ciudad o municipio</label>
        <select
          id={`${idPrefijo}-ciu`}
          className="campo"
          value={ciudad}
          required={requerido}
          disabled={!dep}
          onChange={(e) => onCambio(departamento, e.target.value)}
        >
          <option value="">{requerido && dep ? "Elige una" : "Todas"}</option>
          {dep?.municipios.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
    </>
  );
}
