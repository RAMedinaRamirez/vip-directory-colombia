"use client";

import Link from "next/link";
import { useState } from "react";
import { bancosOrigen, breB, duraciones, planes, precioPlan, type IdPlan } from "@/data/pagos";
import { crearSolicitud, nuevaReferencia, type SolicitudPago } from "@/lib/pagosStore";
import { formatoCOP } from "@/lib/slug";
import TarjetasVisibilidad from "@/components/TarjetasVisibilidad";
import { CREDITOS_FUNDADORA, CUPOS_FUNDADORAS, TRAMOS_FUNDADORAS } from "@/data/fundadoras";
import CuentaCupos from "@/components/CuentaCupos";

// Sesión de ejemplo del prototipo: en producción viene de la cuenta de la modelo.
const SESION = { perfil: "Valentina Rossi", slug: "valentina-rossi" };

type Paso = "instrucciones" | "comprobante" | "enviado";

/** Fila, Gratis, Premium, VIP. */
const comparacion: [string, ...(string | boolean)[]][] = [
  ["Perfil verificado y publicado", true, true, true],
  ["Fotos y videos", "6 fotos", "15 fotos y 2 videos", "20 fotos y 5 videos"],
  ["Etiqueta en tu perfil", false, "Premium", "VIP"],
  ["Lugar en búsquedas y en tu ciudad", "Normal", "Destacado", "Primeros lugares"],
  ["Aparecer en portada", false, false, true],
  ["Estadísticas de visitas", false, true, "Avanzadas"],
];

function Copiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      className="shrink-0 rounded-full border border-champagne/50 px-3 py-1.5 font-label text-xs tracking-wider text-champagne uppercase hover:bg-champagne/10"
      aria-label={`Copiar ${etiqueta}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setHecho(true);
          setTimeout(() => setHecho(false), 1800);
        } catch {}
      }}
    >
      {hecho ? "Copiado" : "Copiar"}
    </button>
  );
}

function Dato({ k, v, copiar, destacado }: { k: string; v: string; copiar?: string; destacado?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-label text-xs tracking-widest text-niebla uppercase">{k}</p>
        <p className={`mt-0.5 break-words ${destacado ? "font-display text-2xl text-champagne" : "text-marfil"}`}>{v}</p>
      </div>
      {copiar && <Copiar texto={copiar} etiqueta={k.toLowerCase()} />}
    </div>
  );
}

export default function Planes({ pagosActivos = false }: { pagosActivos?: boolean }) {
  const [dur, setDur] = useState(duraciones[0]);
  const [plan, setPlan] = useState<IdPlan | null>(null);
  const [paso, setPaso] = useState<Paso>("instrucciones");
  const [referencia, setReferencia] = useState("");
  const [error, setError] = useState("");
  const [enviada, setEnviada] = useState<SolicitudPago | null>(null);
  const [form, setForm] = useState({ banco: "", titular: "", numero: "", fecha: "", archivo: "" });

  const elegido = planes.find((p) => p.id === plan);
  const total = elegido ? precioPlan(elegido.mensual, dur.meses) : 0;

  function abrir(id: IdPlan) {
    setPlan(id);
    setPaso("instrucciones");
    setReferencia(nuevaReferencia());
    setError("");
    setForm({ banco: "", titular: "", numero: "", fecha: "", archivo: "" });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!form.banco || !form.titular || !form.numero || !form.fecha || !form.archivo) {
      setError("Completa todos los datos y adjunta el comprobante.");
      return;
    }
    if (!plan) return;
    const s = crearSolicitud({
      referencia, perfil: SESION.perfil, perfilSlug: SESION.slug, plan, meses: dur.meses, monto: total,
      bancoOrigen: form.banco, titularOrigen: form.titular, numeroComprobante: form.numero,
      comprobante: form.archivo, fechaTransferencia: form.fecha,
    });
    setEnviada(s);
    setPaso("enviado");
  }

  function archivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) { setError("El comprobante debe ser JPG, PNG, WEBP o PDF."); return; }
    if (f.size > 5 * 1024 * 1024) { setError("El comprobante no puede superar 5 MB."); return; }
    setError("");
    setForm((s) => ({ ...s, archivo: f.name }));
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Planes de publicidad</p>
        <h1 className="mt-3 font-display text-4xl text-balance sm:text-5xl">Más visibilidad para tu perfil</h1>
        <p className="mt-4 text-niebla">
          Precios en pesos colombianos. Publicar es gratis; solo cobramos la publicidad de tu perfil. No cobramos comisiones ni
          intermediamos servicios.
        </p>
      </div>

      <Link
        href="/publica-gratis"
        className="brillo mx-auto mt-8 flex max-w-3xl flex-col items-center gap-2 rounded-2xl bg-gradient-to-r from-oro via-champagne to-champagne-claro px-6 py-5 text-center text-onix sm:flex-row sm:justify-between sm:text-left"
      >
        <span>
          <span className="block font-label text-xs tracking-[.25em] uppercase">Oferta Fundadoras · primeras {CUPOS_FUNDADORAS}</span>
          <span className="mt-1 block font-display text-2xl sm:text-3xl">Publica gratis y recibe hasta {formatoCOP(CREDITOS_FUNDADORA)} de saldo</span>
          <span className="mt-1 block text-sm">
            {TRAMOS_FUNDADORAS.map((t, i) => `Cupos ${i ? TRAMOS_FUNDADORAS[i - 1].hasta + 1 : 1} a ${t.hasta}: ${formatoCOP(t.creditos)}`).join(" · ")}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-onix px-5 py-2.5 font-label text-sm tracking-wider text-champagne uppercase">Quiero mi saldo</span>
      </Link>
      <CuentaCupos className="mx-auto mt-4 max-w-md" />
      <p className="mx-auto mt-3 max-w-3xl text-center text-xs text-niebla">
        Con el saldo de tu cuenta pagas cualquiera de estos planes desde «Mi perfil». Puedes recargarlo cuando quieras.
      </p>


      <ol className="mx-auto mt-12 grid max-w-5xl gap-3 sm:grid-cols-3">
        {[
          ["Publica gratis", "Crea tu perfil y verifícate. Publicar no cuesta nada."],
          ["Usa tu saldo", "Las Fundadoras ya traen saldo. Si se te acaba, recargas tu cuenta."],
          ["Compra con un toque", "Desde «Mi perfil» eliges el servicio y se activa al instante."],
        ].map(([t, d], i) => (
          <li key={t} className="flex gap-3 rounded-2xl border border-grafito bg-carbon p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-champagne font-label text-sm text-onix">{i + 1}</span>
            <span>
              <span className="block font-display text-xl">{t}</span>
              <span className="mt-0.5 block text-sm text-niebla">{d}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className="mt-14" aria-labelledby="visibilidad">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Sé más visible</p>
          <h2 id="visibilidad" className="mt-3 font-display text-4xl">Aumenta tus visitas</h2>
          <p className="mt-3 text-niebla">Elige el servicio y por cuánto tiempo. Mientras más días, menos pagas por día.</p>
        </div>
        <TarjetasVisibilidad className="mx-auto mt-10 grid max-w-7xl gap-5 sm:grid-cols-2 xl:grid-cols-4" />
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/mi-perfil/recargar" className="boton-linea">Recargar cuenta</Link>
          <Link href="/registro" className="boton-linea">Crear perfil gratis</Link>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-4xl" aria-labelledby="comparar">
        <h2 id="comparar" className="text-center font-display text-3xl">Compara Gratis, Premium y VIP</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-grafito">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-carbon">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-xs tracking-widest text-niebla uppercase">Incluye</th>
                {planes.map((p) => (
                  <th key={p.id} scope="col" className={`px-4 py-3 text-center font-display text-xl ${p.id === "vip" ? "text-champagne" : ""}`}>
                    {p.nombre}
                    <span className="block font-label text-xs font-normal text-niebla">{p.mensual ? `${formatoCOP(p.mensual)} / 30 días` : "Siempre gratis"}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-grafito">
              {comparacion.map(([fila, ...valores]) => (
                <tr key={fila}>
                  <th scope="row" className="px-4 py-3 font-normal">{fila}</th>
                  {valores.map((v, i) => (
                    <td key={i} className="px-4 py-3 text-center">
                      {v === true ? <span className="text-champagne" aria-label="Sí">✓</span> : v === false ? <span className="text-grafito" aria-label="No">—</span> : <span className="text-niebla">{v}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {pagosActivos && (
      <>
      <div className="mt-14 flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Duración">
        {duraciones.map((d) => (
          <button key={d.meses} type="button" role="radio" aria-checked={dur.meses === d.meses} onClick={() => setDur(d)}
            className={`min-h-11 rounded-full border px-5 font-label text-sm transition ${dur.meses === d.meses ? "border-champagne bg-champagne text-onix" : "border-grafito text-niebla hover:text-marfil"}`}>
            {d.texto}{d.descuento ? ` · −${d.descuento * 100} %` : ""}
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {planes.map((p) => {
          const precio = precioPlan(p.mensual, dur.meses);
          const destacado = p.id === "vip";
          return (
            <div key={p.id} className={`flex flex-col rounded-2xl border p-7 ${destacado ? "border-champagne bg-gradient-to-b from-champagne/10 to-carbon" : "border-grafito bg-carbon"}`}>
              <h2 className="font-display text-3xl">{p.nombre}</h2>
              <p className="mt-4 font-display text-4xl whitespace-nowrap text-champagne">{p.mensual ? formatoCOP(precio) : "Gratis"}</p>
              <p className="mt-1 text-sm text-niebla">{p.mensual ? `por ${dur.texto}` : "para siempre"}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.beneficios.map((b) => <li key={b} className="flex gap-2"><span className="text-champagne">◆</span>{b}</li>)}
              </ul>
              {p.id !== "gratuito" ? (
                <button type="button" className={destacado ? "boton mt-8" : "boton-linea mt-8"} onClick={() => abrir(p.id as IdPlan)}>
                  Elegir {p.nombre}
                </button>
              ) : (
                <Link href="/registro" className="boton-linea mt-8">Crear perfil</Link>
              )}
            </div>
          );
        })}
      </div>
      </>
      )}

      {pagosActivos && (
      <>
      <section className="mx-auto mt-14 max-w-3xl rounded-2xl border border-grafito bg-carbon p-6 sm:p-8">
        <h2 className="font-display text-3xl">Cómo funciona el pago con Bre-B</h2>
        <ol className="mt-5 space-y-3 text-niebla">
          <li><span className="text-champagne">1.</span> Eliges el plan y te damos la llave Bre-B, el monto exacto y una referencia única.</li>
          <li><span className="text-champagne">2.</span> Transfieres desde la app de tu banco o billetera con la opción de enviar con llave. La transferencia es inmediata.</li>
          <li><span className="text-champagne">3.</span> Subes el comprobante. Nuestro equipo confirma que el dinero llegó y activa tu plan, normalmente en menos de {breB.horasConfirmacion} horas ({breB.horario.toLowerCase()}).</li>
        </ol>
      </section>
      <p className="mt-6 text-center text-xs text-niebla">Precios, llave y datos de la cuenta son de ejemplo. El administrador podrá cambiarlos.</p>
      </>
      )}

      {elegido && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-onix/85 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Pago con Bre-B">
          <div className="aparecer my-auto w-full max-w-lg rounded-2xl border border-grafito bg-carbon p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-label text-xs tracking-widest text-niebla uppercase">
                  {paso === "instrucciones" ? "Paso 1 de 2 · Transfiere" : paso === "comprobante" ? "Paso 2 de 2 · Comprobante" : "Solicitud enviada"}
                </p>
                <p className="mt-1 font-display text-2xl">Plan {elegido.nombre} · {dur.texto}</p>
              </div>
              <button type="button" aria-label="Cerrar" className="h-10 w-10 shrink-0 text-niebla hover:text-marfil" onClick={() => setPlan(null)}>✕</button>
            </div>

            {paso === "instrucciones" && (
              <>
                <div className="mt-4 divide-y divide-grafito border-y border-grafito">
                  <Dato k="Monto exacto" v={formatoCOP(total)} destacado copiar={String(total)} />
                  <Dato k={`Llave Bre-B · ${breB.tipoLlave}`} v={breB.llave} copiar={breB.llave} />
                  <Dato k="Titular que debe aparecer" v={`${breB.titular} · NIT ${breB.nit}`} />
                  <Dato k="Referencia (escríbela en el mensaje)" v={referencia} copiar={referencia} />
                </div>
                <ol className="mt-5 space-y-2 text-sm leading-relaxed text-niebla">
                  <li>1. Abre la app de tu banco o billetera y elige <strong className="text-marfil">enviar con llave Bre-B</strong>.</li>
                  <li>2. Pega la llave y verifica que el titular sea <strong className="text-marfil">{breB.titular}</strong> antes de enviar.</li>
                  <li>3. Envía el monto exacto y escribe la referencia <strong className="text-marfil">{referencia}</strong> en el mensaje.</li>
                  <li>4. Guarda una captura del comprobante.</li>
                </ol>
                <button type="button" className="boton mt-6 w-full" onClick={() => setPaso("comprobante")}>Ya transferí, subir comprobante</button>
              </>
            )}

            {paso === "comprobante" && (
              <form onSubmit={enviar} className="mt-5 space-y-4">
                <p className="rounded-lg bg-onix px-4 py-3 text-sm text-niebla">
                  Referencia <strong className="text-champagne">{referencia}</strong> · {formatoCOP(total)}
                </p>
                <div>
                  <label htmlFor="banco" className="etiqueta">Banco o billetera de origen</label>
                  <select id="banco" className="campo" value={form.banco} onChange={(e) => setForm((s) => ({ ...s, banco: e.target.value }))}>
                    <option value="">Elige uno</option>
                    {bancosOrigen.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="titular" className="etiqueta">Titular de la cuenta</label>
                    <input id="titular" className="campo" value={form.titular} onChange={(e) => setForm((s) => ({ ...s, titular: e.target.value }))} />
                  </div>
                  <div>
                    <label htmlFor="numero" className="etiqueta">N.º de comprobante</label>
                    <input id="numero" className="campo" value={form.numero} onChange={(e) => setForm((s) => ({ ...s, numero: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label htmlFor="fecha" className="etiqueta">Fecha y hora de la transferencia</label>
                  <input id="fecha" type="datetime-local" className="campo" value={form.fecha} onChange={(e) => setForm((s) => ({ ...s, fecha: e.target.value }))} />
                </div>
                <label htmlFor="comp" className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-4 text-center ${form.archivo ? "border-champagne bg-champagne/5" : "border-grafito hover:border-champagne/60"}`}>
                  <span className="font-label text-sm text-champagne-claro">{form.archivo ? "Comprobante adjunto" : "Adjuntar comprobante"}</span>
                  <span className="text-xs break-all text-niebla">{form.archivo || "Captura o PDF · JPG, PNG, WEBP o PDF hasta 5 MB"}</span>
                  <input id="comp" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={archivo} />
                </label>
                {error && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <button type="button" className="boton-linea sm:flex-1" onClick={() => setPaso("instrucciones")}>Ver datos de pago</button>
                  <button type="submit" className="boton sm:flex-1">Enviar comprobante</button>
                </div>
                <p className="text-center text-xs text-niebla">Prototipo: el archivo no se sube; la solicitud queda en este navegador.</p>
              </form>
            )}

            {paso === "enviado" && enviada && (
              <div className="mt-5">
                <p className="leading-relaxed text-niebla">
                  Recibimos tu comprobante con la referencia <strong className="text-champagne">{enviada.referencia}</strong>. Cuando confirmemos que
                  llegaron {formatoCOP(enviada.monto)} a nuestra cuenta, activaremos tu plan {elegido.nombre} y te avisaremos por correo. Suele tardar
                  menos de {breB.horasConfirmacion} horas.
                </p>
                <p className="mt-4 inline-flex rounded-full border border-champagne/50 px-3 py-1 font-label text-xs tracking-wider text-champagne uppercase">Pendiente de confirmación</p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link href="/ingresar" className="boton sm:flex-1">Ver mis pagos</Link>
                  <Link href="/admin/pagos" className="boton-linea sm:flex-1">Ver como administrador</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
