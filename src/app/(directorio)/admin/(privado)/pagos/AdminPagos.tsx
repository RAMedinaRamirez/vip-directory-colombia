"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { breB, planes } from "@/data/pagos";
import { confirmarPago, rechazarPago, reiniciarEjemplos, textoEstado, usePagos, type EstadoPago, type SolicitudPago } from "@/lib/pagosStore";
import { formatoCOP } from "@/lib/slug";

const ADMIN = "admin@ejemplo.co";

const motivos = [
  "El dinero no aparece en la cuenta",
  "Monto distinto al del plan",
  "La referencia no aparece en el mensaje",
  "Comprobante ilegible o alterado",
  "Comprobante duplicado",
  "Otro motivo",
];

function fecha(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

const colorEstado: Record<EstadoPago, string> = {
  pendiente: "border-champagne/60 text-champagne",
  confirmado: "border-emerald-400/50 text-emerald-300",
  rechazado: "border-red-400/50 text-red-300",
};

function Fila({ p }: { p: SolicitudPago }) {
  const [abierta, setAbierta] = useState(p.estado === "pendiente");
  const [chequeos, setChequeos] = useState<Record<string, boolean>>({});
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [detalle, setDetalle] = useState("");
  const plan = planes.find((x) => x.id === p.plan);
  const lista = [
    ["llego", `El dinero llegó a la cuenta de ${breB.titular}`],
    ["monto", `El monto recibido es exactamente ${formatoCOP(p.monto)}`],
    ["ref", `El mensaje de la transferencia incluye ${p.referencia}`],
  ] as const;
  const todo = lista.every(([k]) => chequeos[k]);

  return (
    <li className="rounded-2xl border border-grafito bg-carbon">
      <button type="button" className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
        <div className="min-w-0">
          <p className="font-label text-xs tracking-widest text-niebla uppercase">{p.referencia} · {fecha(p.creado)}</p>
          <p className="mt-1 font-display text-2xl">{p.perfil}</p>
          <p className="text-sm text-niebla">Plan {plan?.nombre} · {p.meses} {p.meses === 1 ? "mes" : "meses"}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-display text-2xl whitespace-nowrap text-champagne-claro">{formatoCOP(p.monto)}</span>
          <span className={`rounded-full border px-3 py-1 font-label text-xs tracking-wide whitespace-nowrap ${colorEstado[p.estado]}`}>{textoEstado[p.estado]}</span>
        </div>
      </button>

      {abierta && (
        <div className="grid gap-6 border-t border-grafito p-5 lg:grid-cols-2">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {[
              ["Banco de origen", p.bancoOrigen],
              ["Titular de origen", p.titularOrigen],
              ["N.º de comprobante", p.numeroComprobante],
              ["Fecha de transferencia", fecha(p.fechaTransferencia)],
              ["Comprobante", p.comprobante],
              ["Perfil", p.perfilSlug],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="font-label text-xs tracking-wider text-niebla uppercase">{k}</dt>
                <dd className="mt-0.5 break-all">{k === "Perfil" ? <Link href={`/modelos/${v}`} className="text-champagne hover:underline">/modelos/{v}</Link> : v}</dd>
              </div>
            ))}
          </dl>

          {p.estado === "pendiente" ? (
            <div>
              <p className="font-label text-sm tracking-wider text-champagne-claro">Antes de confirmar, revisa el extracto de la cuenta</p>
              <div className="mt-3 space-y-2">
                {lista.map(([k, t]) => (
                  <label key={k} className="flex min-h-11 items-start gap-3 rounded-lg border border-grafito px-3 py-2.5 text-sm">
                    <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" checked={!!chequeos[k]} onChange={(e) => setChequeos((s) => ({ ...s, [k]: e.target.checked }))} />
                    {t}
                  </label>
                ))}
              </div>
              {rechazando ? (
                <div className="mt-4 space-y-3">
                  <label htmlFor={`m-${p.id}`} className="etiqueta">Motivo del rechazo (se envía a la modelo)</label>
                  <select id={`m-${p.id}`} className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                    <option value="">Elige un motivo</option>
                    {motivos.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  <textarea aria-label="Detalle del rechazo" rows={2} className="campo" placeholder="Detalle opcional" value={detalle} onChange={(e) => setDetalle(e.target.value)} />
                  <div className="flex gap-3">
                    <button type="button" className="boton-linea flex-1" onClick={() => setRechazando(false)}>Cancelar</button>
                    <button type="button" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-red-400/90 px-6 font-label text-sm tracking-wider text-onix uppercase hover:bg-red-300 disabled:opacity-40"
                      disabled={!motivo} onClick={() => rechazarPago(p.id, ADMIN, detalle ? `${motivo}. ${detalle}` : motivo)}>
                      Rechazar pago
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button type="button" className="boton-linea sm:flex-1" onClick={() => setRechazando(true)}>Rechazar</button>
                  <button type="button" className="boton sm:flex-1" disabled={!todo} onClick={() => confirmarPago(p.id, ADMIN)}>Confirmar y activar plan</button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-onix p-4 text-sm leading-relaxed">
              <p className="font-label text-xs tracking-widest text-niebla uppercase">Bitácora</p>
              <p className="mt-2">
                {p.estado === "confirmado" ? "Confirmado" : "Rechazado"} por <strong>{p.revisadoPor}</strong> el {p.revisadoEl && fecha(p.revisadoEl)}.
              </p>
              {p.vigenteHasta && <p className="mt-1 text-niebla">Plan activo hasta el {p.vigenteHasta}.</p>}
              {p.motivoRechazo && <p className="mt-1 text-niebla">Motivo: {p.motivoRechazo}</p>}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function AdminPagos() {
  const pagos = usePagos();
  const [filtro, setFiltro] = useState<EstadoPago | "todos">("pendiente");
  const [q, setQ] = useState("");

  const visibles = useMemo(() => {
    const t = q.trim().toLowerCase();
    return pagos.filter(
      (p) => (filtro === "todos" || p.estado === filtro) && (!t || p.referencia.toLowerCase().includes(t) || p.perfil.toLowerCase().includes(t) || p.numeroComprobante.toLowerCase().includes(t)),
    );
  }, [pagos, filtro, q]);

  const pendientes = pagos.filter((p) => p.estado === "pendiente");
  const confirmados = pagos.filter((p) => p.estado === "confirmado");
  const resumen = [
    ["Por confirmar", String(pendientes.length)],
    ["Monto por confirmar", formatoCOP(pendientes.reduce((a, p) => a + p.monto, 0))],
    ["Confirmado", formatoCOP(confirmados.reduce((a, p) => a + p.monto, 0))],
    ["Llave de cobro", breB.llave],
  ];
  const filtros: Array<[EstadoPago | "todos", string]> = [["pendiente", "Pendientes"], ["confirmado", "Confirmados"], ["rechazado", "Rechazados"], ["todos", "Todos"]];

  return (
    <div className="pt-6">
      <h1 className="font-display text-4xl text-balance sm:text-5xl">
        {pendientes.length === 0 ? "No hay pagos por confirmar" : `${pendientes.length} ${pendientes.length === 1 ? "pago espera" : "pagos esperan"} confirmación`}
      </h1>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {resumen.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-grafito bg-carbon p-4">
            <p className="font-label text-xs tracking-widest text-niebla uppercase">{k}</p>
            <p className="mt-1 font-display text-2xl break-all text-champagne-claro">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {filtros.map(([v, t]) => (
            <button key={v} type="button" role="tab" aria-selected={filtro === v} onClick={() => setFiltro(v)}
              className={`min-h-10 rounded-full border px-4 font-label text-sm ${filtro === v ? "border-champagne bg-champagne text-onix" : "border-grafito text-niebla hover:text-marfil"}`}>
              {t}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Buscar por referencia, perfil o comprobante" placeholder="Buscar referencia, perfil o comprobante" className="campo sm:w-80" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {visibles.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-grafito p-10 text-center text-niebla">No hay solicitudes con este filtro.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {visibles.map((p) => <Fila key={`${p.id}-${p.estado}`} p={p} />)}
        </ul>
      )}
      <button type="button" className="mt-8 font-label text-xs tracking-wider text-niebla underline-offset-4 hover:text-champagne hover:underline" onClick={reiniciarEjemplos}>
        Restablecer datos de ejemplo
      </button>
    </div>
  );
}
