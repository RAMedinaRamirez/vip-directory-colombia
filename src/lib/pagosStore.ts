"use client";

/**
 * Almacén de solicitudes de pago del PROTOTIPO. Vive en localStorage para que
 * lo que se envía desde /planes aparezca en /admin/pagos en el mismo navegador.
 * En producción: tabla `pagos` en PostgreSQL, comprobantes en S3 privado y
 * cada confirmación o rechazo registrado en la bitácora de auditoría.
 */
import { useSyncExternalStore } from "react";
import type { IdPlan } from "@/data/pagos";

export type EstadoPago = "pendiente" | "confirmado" | "rechazado";

export interface SolicitudPago {
  id: string;
  referencia: string; // va en el mensaje de la transferencia
  perfil: string; // nombre artístico
  perfilSlug: string;
  plan: IdPlan;
  meses: number;
  monto: number;
  bancoOrigen: string;
  titularOrigen: string;
  numeroComprobante: string;
  comprobante: string; // nombre del archivo
  fechaTransferencia: string; // AAAA-MM-DDTHH:mm
  creado: string; // ISO
  estado: EstadoPago;
  revisadoPor?: string;
  revisadoEl?: string;
  motivoRechazo?: string;
  vigenteHasta?: string; // AAAA-MM-DD
}

const CLAVE = "vipdc-pagos-v1";

const ejemplos: SolicitudPago[] = [
  {
    id: "p1", referencia: "VIP-4K7Q2M", perfil: "Camila Duarte", perfilSlug: "camila-duarte", plan: "vip", meses: 1, monto: 218900,
    bancoOrigen: "Nequi", titularOrigen: "C. Duarte", numeroComprobante: "M8812301", comprobante: "comprobante-nequi.jpg",
    fechaTransferencia: "2026-12-06T21:14", creado: "2026-12-06T21:16:00.000Z", estado: "pendiente",
  },
  {
    id: "p2", referencia: "VIP-9X3B7T", perfil: "Gabriela Soto", perfilSlug: "gabriela-soto", plan: "premium", meses: 3, monto: 242730,
    bancoOrigen: "Bancolombia", titularOrigen: "G. Soto", numeroComprobante: "0049213377", comprobante: "captura-bancolombia.png",
    fechaTransferencia: "2026-12-06T18:02", creado: "2026-12-06T18:05:00.000Z", estado: "pendiente",
  },
  {
    id: "p3", referencia: "VIP-2H8N5R", perfil: "Valentina Rossi", perfilSlug: "valentina-rossi", plan: "vip", meses: 1, monto: 218900,
    bancoOrigen: "Davivienda", titularOrigen: "V. Rossi", numeroComprobante: "771203", comprobante: "pago-davivienda.pdf",
    fechaTransferencia: "2026-12-05T10:40", creado: "2026-12-05T10:42:00.000Z", estado: "confirmado",
    revisadoPor: "admin@ejemplo.co", revisadoEl: "2026-12-05T11:30:00.000Z", vigenteHasta: "2027-01-05",
  },
  {
    id: "p4", referencia: "VIP-7C1D9W", perfil: "Daniela Cruz", perfilSlug: "daniela-cruz", plan: "premium", meses: 1, monto: 103900,
    bancoOrigen: "Daviplata", titularOrigen: "D. Cruz", numeroComprobante: "DP55120", comprobante: "daviplata.jpg",
    fechaTransferencia: "2026-12-04T15:20", creado: "2026-12-04T15:22:00.000Z", estado: "rechazado",
    revisadoPor: "admin@ejemplo.co", revisadoEl: "2026-12-04T17:00:00.000Z", motivoRechazo: "El dinero no aparece en la cuenta. Monto distinto al del plan.",
  },
];

const oyentes = new Set<() => void>();
let cache: SolicitudPago[] | null = null;

function leer(): SolicitudPago[] {
  if (cache) return cache;
  try {
    const crudo = localStorage.getItem(CLAVE);
    cache = crudo ? (JSON.parse(crudo) as SolicitudPago[]) : ejemplos;
  } catch {
    cache = ejemplos;
  }
  return cache;
}

function guardar(lista: SolicitudPago[]) {
  cache = lista;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {}
  oyentes.forEach((o) => o());
}

function suscribir(o: () => void) {
  oyentes.add(o);
  const alCambiar = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      cache = null;
      o();
    }
  };
  window.addEventListener("storage", alCambiar);
  return () => {
    oyentes.delete(o);
    window.removeEventListener("storage", alCambiar);
  };
}

const vacio: SolicitudPago[] = [];

export function usePagos(): SolicitudPago[] {
  return useSyncExternalStore(suscribir, leer, () => vacio);
}

export function nuevaReferencia(): string {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "VIP-";
  const azar = crypto.getRandomValues(new Uint32Array(6));
  for (const n of azar) r += letras[n % letras.length];
  return r;
}

export function crearSolicitud(s: Omit<SolicitudPago, "id" | "creado" | "estado">): SolicitudPago {
  const nueva: SolicitudPago = { ...s, id: crypto.randomUUID(), creado: new Date().toISOString(), estado: "pendiente" };
  guardar([nueva, ...leer()]);
  return nueva;
}

function sumarMeses(desde: Date, meses: number): string {
  const d = new Date(desde);
  d.setMonth(d.getMonth() + meses);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function confirmarPago(id: string, admin: string) {
  guardar(
    leer().map((p) =>
      p.id === id
        ? { ...p, estado: "confirmado", revisadoPor: admin, revisadoEl: new Date().toISOString(), motivoRechazo: undefined, vigenteHasta: sumarMeses(new Date(), p.meses) }
        : p,
    ),
  );
}

export function rechazarPago(id: string, admin: string, motivo: string) {
  guardar(
    leer().map((p) =>
      p.id === id ? { ...p, estado: "rechazado", revisadoPor: admin, revisadoEl: new Date().toISOString(), motivoRechazo: motivo, vigenteHasta: undefined } : p,
    ),
  );
}

export function reiniciarEjemplos() {
  guardar(ejemplos);
}

export const textoEstado: Record<EstadoPago, string> = {
  pendiente: "Pendiente de confirmación",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
};
