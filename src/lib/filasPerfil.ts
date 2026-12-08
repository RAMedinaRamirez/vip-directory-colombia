import { caracteristicas, clavesCaracteristicas, medidas, mediosContacto, normalizarContacto, type ClaveMedida } from "@/data/catalogo";
import type { DatosPublicos } from "@/lib/servidor/almacen";

/** Perfil público en filas legibles, para revisar y comparar en el panel. */
export function filasPerfil(u: DatosPublicos): Array<[string, string]> {
  return [
    ["Nombre artístico", u.artistico],
    ["Categoría", u.categoria ?? ""],
    ["Edad pública", u.edadPublica ? `${u.edadPublica} años` : ""],
    ["Ciudad", `${u.ciudad}, ${u.departamento}`],
    ["Nacionalidad", u.nacionalidad],
    ["Estatura / peso", `${u.estatura ?? "—"} cm / ${u.peso ?? "—"} kg`],
    ...(Object.keys(medidas) as ClaveMedida[]).map((k): [string, string] => [medidas[k], u.medidas?.[k] ?? ""]),
    ...clavesCaracteristicas.map((k): [string, string] => [caracteristicas[k].etiqueta, u.atributos?.[k] ?? (k === "colorCabello" ? u.cabello : k === "ojos" ? u.ojos : "")]),
    ["Servicios", (u.servicios ?? []).join(", ")],
    ["Descripción", u.descripcion],
    ["Medios autorizados", mediosContacto.filter((m) => normalizarContacto(u.contacto)[m.clave]).map((m) => m.texto).join(", ")],
    ["Contacto público", Object.entries(u.datosContacto ?? {}).map(([k, v]) => `${k}: ${v}`).join(" · ")],
  ];
}
