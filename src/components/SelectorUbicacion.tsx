"use client";

import { PAIS_PUBLICACION, departamentos } from "@/data/colombia";
import { paises } from "@/data/paises";

/**
 * Selector dependiente: país → departamento → municipio (lista cerrada, sin texto libre).
 * Si se pasa `onPais`, muestra también el país; cualquier país distinto de Colombia
 * bloquea departamento y ciudad y muestra una alerta, porque por ahora solo se publica en Colombia.
 */
export default function SelectorUbicacion({
  departamento,
  ciudad,
  onCambio,
  pais,
  onPais,
  etiquetaPais = "País",
  idPrefijo = "ubic",
  requerido = false,
  vacios = ["Todos", "Todas"],
}: {
  departamento: string;
  ciudad: string;
  onCambio: (departamento: string, ciudad: string) => void;
  pais?: string;
  onPais?: (pais: string) => void;
  etiquetaPais?: string;
  idPrefijo?: string;
  requerido?: boolean;
  /** Texto de la opción vacía de departamento y de ciudad. */
  vacios?: [string, string];
}) {
  const fuera = !!onPais && pais !== PAIS_PUBLICACION;
  const dep = fuera ? undefined : departamentos.find((d) => d.nombre === departamento);
  const ast = requerido ? " *" : "";
  return (
    <>
      {onPais && (
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefijo}-pais`} className="etiqueta">{etiquetaPais}{ast}</label>
          <select
            id={`${idPrefijo}-pais`}
            className="campo"
            value={pais}
            required={requerido}
            onChange={(e) => {
              onPais(e.target.value);
              if (e.target.value !== PAIS_PUBLICACION) onCambio("", "");
            }}
          >
            {paises.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {fuera && (
            <p role="alert" className="mt-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              ⚠️ Por ahora el directorio solo publica perfiles en Colombia. Elige Colombia para continuar; cuando abramos otros países te
              avisaremos.
            </p>
          )}
        </div>
      )}
      <div>
        <label htmlFor={`${idPrefijo}-dep`} className="etiqueta">Departamento{ast}</label>
        <select
          id={`${idPrefijo}-dep`}
          className="campo"
          value={fuera ? "" : departamento}
          required={requerido}
          disabled={fuera}
          onChange={(e) => onCambio(e.target.value, "")}
        >
          <option value="">{requerido ? "Elige uno" : vacios[0]}</option>
          {departamentos.map((d) => (
            <option key={d.slug} value={d.nombre}>{d.nombre}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefijo}-ciu`} className="etiqueta">Ciudad o municipio{ast}</label>
        <select
          id={`${idPrefijo}-ciu`}
          className="campo"
          value={dep?.municipios.includes(ciudad) ? ciudad : ""}
          required={requerido}
          disabled={!dep}
          onChange={(e) => onCambio(departamento, e.target.value)}
        >
          <option value="">{requerido ? (dep ? "Elige una" : "Primero elige el departamento") : vacios[1]}</option>
          {dep?.municipios.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
    </>
  );
}
