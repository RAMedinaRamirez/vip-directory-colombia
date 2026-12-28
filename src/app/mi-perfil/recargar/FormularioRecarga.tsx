"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AVISO_RECARGA, VERSION_TERMINOS } from "@/data/legal";
import { formatoCOP } from "@/lib/slug";

const sugeridos = [50_000, 100_000, 200_000, 500_000];

function Copiar({ texto }: { texto: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      className="shrink-0 rounded-full border border-champagne/50 px-3 py-1.5 font-label text-xs tracking-wider text-champagne uppercase hover:bg-champagne/10"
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

function Dato({ k, v, copiar }: { k: string; v: string; copiar?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-label text-xs tracking-widest text-niebla uppercase">{k}</p>
        <p className="mt-0.5 font-display text-2xl break-words text-marfil">{v}</p>
      </div>
      {copiar && <Copiar texto={copiar} />}
    </div>
  );
}

interface Props { llave: string; titular: string; referencia: string; bancos: string[]; minimo: number; maximo: number; horas: number }

export default function FormularioRecarga({ llave, titular, referencia, bancos, minimo, maximo, horas }: Props) {
  const router = useRouter();
  const [monto, setMonto] = useState(100_000);
  const [banco, setBanco] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (monto < minimo || monto > maximo) return setError(`El valor debe estar entre ${formatoCOP(minimo)} y ${formatoCOP(maximo)}.`);
    if (!banco) return setError("Elige el banco o billetera desde donde enviaste.");
    if (!archivo) return setError("Adjunta la captura o el PDF del comprobante.");
    setEnviando(true);
    try {
      const f = new FormData();
      f.set("monto", String(monto));
      f.set("banco", banco);
      f.set("comprobante", archivo);
      f.set("terminos", VERSION_TERMINOS);
      f.set("aceptado", new Date().toISOString());
      const res = await fetch("/api/cuenta/recargas", { method: "POST", body: f });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.error ?? "No se pudo enviar.");
      setListo(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar.");
    } finally {
      setEnviando(false);
    }
  }

  if (listo) {
    return (
      <div role="status" className="mt-8 rounded-2xl border border-champagne/50 bg-champagne/10 p-6">
        <p className="font-display text-2xl">Recibimos tu comprobante</p>
        <p className="mt-2 text-niebla">
          Vamos a revisar que lleguen {formatoCOP(monto)} a nuestra cuenta. Cuando lo confirmemos, se suman a tu saldo y te avisamos por correo.
          Suele tardar menos de {horas} horas.
        </p>
        <button type="button" className="boton-linea mt-4" onClick={() => { setListo(false); setArchivo(null); }}>Hacer otra recarga</button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="mt-8 space-y-8">
      <section>
        <h2 className="flex items-center gap-3 font-display text-2xl">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-champagne font-label text-sm text-onix">1</span>
          ¿Cuánto quieres recargar?
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Valor sugerido">
          {sugeridos.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={monto === m} onClick={() => setMonto(m)}
              className={`min-h-12 rounded-xl border font-display text-xl transition ${monto === m ? "border-champagne bg-champagne text-onix" : "border-grafito bg-carbon text-champagne-claro hover:border-champagne/60"}`}>
              {formatoCOP(m)}
            </button>
          ))}
        </div>
        <label htmlFor="monto" className="etiqueta mt-4 block">Otro valor</label>
        <input id="monto" className="campo" inputMode="numeric" value={monto ? String(monto) : ""}
          onChange={(e) => setMonto(Number(e.target.value.replace(/\D/g, "").slice(0, 7)) || 0)} />
      </section>

      <section>
        <h2 className="flex items-center gap-3 font-display text-2xl">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-champagne font-label text-sm text-onix">2</span>
          Envía la transferencia por Bre-B
        </h2>
        <p className="mt-4 rounded-xl border border-champagne/50 bg-champagne/10 px-4 py-3 text-sm">
          <strong>Antes de pagar:</strong> {AVISO_RECARGA} <Link href="/terminos" target="_blank" className="text-champagne underline">Ver términos</Link>.
        </p>
        <div className="mt-4 divide-y divide-grafito rounded-2xl border border-grafito bg-carbon px-5">
          <Dato k="Valor" v={formatoCOP(monto)} copiar={String(monto)} />
          <Dato k="Llave Bre-B" v={llave} copiar={llave} />
          <Dato k="Referencia (escríbela en el mensaje)" v={referencia} copiar={referencia} />
        </div>
        <ol className="mt-4 space-y-1.5 text-sm text-niebla">
          <li>• Abre la app de tu banco o billetera y elige <strong className="text-marfil">enviar con llave Bre-B</strong>.</li>
          <li>• Pega la llave y verifica que el titular sea <strong className="text-marfil">{titular}</strong>.</li>
          <li>• Escribe <strong className="text-marfil">{referencia}</strong> en el mensaje y guarda una captura del comprobante.</li>
        </ol>
      </section>

      <section>
        <h2 className="flex items-center gap-3 font-display text-2xl">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-champagne font-label text-sm text-onix">3</span>
          Sube el comprobante
        </h2>
        <label htmlFor="banco" className="etiqueta mt-4 block">Banco o billetera desde donde enviaste</label>
        <select id="banco" className="campo" value={banco} onChange={(e) => setBanco(e.target.value)}>
          <option value="">Elige uno</option>
          {bancos.map((b) => <option key={b}>{b}</option>)}
        </select>
        <label htmlFor="comprobante" className={`mt-4 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-4 text-center ${archivo ? "border-champagne bg-champagne/5" : "border-grafito hover:border-champagne/60"}`}>
          <span className="font-label text-sm text-champagne-claro">{archivo ? "Comprobante adjunto" : "Adjuntar comprobante"}</span>
          <span className="text-xs break-all text-niebla">{archivo?.name ?? "Captura o PDF · JPG, PNG, WEBP o PDF hasta 5 MB"}</span>
          <input id="comprobante" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
        </label>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      <p className="text-sm text-niebla">
        {AVISO_RECARGA} Al enviar el comprobante aceptas los{" "}
        <Link href="/terminos" target="_blank" className="text-champagne underline">Términos y condiciones ({VERSION_TERMINOS})</Link>.
      </p>
      <button type="submit" className="boton w-full" disabled={enviando}>{enviando ? "Enviando…" : `Enviar comprobante de ${formatoCOP(monto)}`}</button>
      <p className="text-center text-xs text-niebla">Revisamos cada recarga a mano. El saldo se suma cuando confirmamos que el dinero llegó.</p>
    </form>
  );
}
