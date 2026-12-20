"use client";

import { departamentos } from "@/data/colombia";

/** Selector dependiente: departamento → municipios (carga dinámica). */
export default function SelectorUbicacion({
  departamento,
  ciudad,
  onCambio,
  idPrefijo = "ubic",
  requerido = false,
  vacios = ["Todos", "Todas"],
}: {
  departamento: string;
  ciudad: string;
  onCambio: (departamento: string, ciudad: string) => void;
  idPrefijo?: string;
  requerido?: boolean;
  /** Texto de la opción vacía de departamento y de ciudad. */
  vacios?: [string, string];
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
          <option value="">{requerido ? "Elige uno" : vacios[0]}</option>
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
          <option value="">{requerido && dep ? "Elige una" : vacios[1]}</option>
          {dep?.municipios.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
    </>
  );
}
