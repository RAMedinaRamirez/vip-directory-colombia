"use client";

import { useState } from "react";
import { LIMITES_RESENA as L } from "@/data/resenas";

type Datos = { alias: string; correo: string; acepto: boolean; sitio: string };

async function llamar(method: "POST" | "PUT", cuerpo: object) {
  const res = await fetch("/api/clientes", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error);
  return d;
}

/** Registro del cliente dentro de la sección de reseñas: alias y correo, y luego el código que llega a ese correo. */
export default function RegistroCliente({ onListo, onCancelar }: { onListo: (alias: string) => void; onCancelar: () => void }) {
  const [datos, setDatos] = useState<Datos>({ alias: "", correo: "", acepto: false, sitio: "" });
  const [paso, setPaso] = useState<"datos" | "codigo">("datos");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const cambiar = (d: Partial<Datos>) => setDatos((x) => ({ ...x, ...d }));

  async function hacer(fn: () => Promise<void>) {
    setOcupado(true);
    setError("");
    setAviso("");
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo completar el registro. Intenta de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  const pedir = (e: React.FormEvent) => {
    e.preventDefault();
    void hacer(async () => {
      await llamar("POST", datos);
      setCodigo("");
      setPaso("codigo");
    });
  };
  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    void hacer(async () => onListo((await llamar("PUT", { ...datos, codigo })).alias));
  };
  const reenviar = () => hacer(async () => {
    await llamar("POST", datos);
    setCodigo("");
    setAviso("Te enviamos un código nuevo. El anterior ya no sirve.");
  });

  if (paso === "codigo") return (
    <form onSubmit={confirmar} className="mb-8 max-w-2xl space-y-5 rounded-2xl border border-champagne/30 bg-carbon p-5 sm:p-6">
      <div>
        <h3 className="font-display text-2xl">Confirma tu correo</h3>
        <p className="mt-1 text-sm text-niebla">Enviamos un código de 6 números a <strong className="break-all text-marfil">{datos.correo}</strong>. Vence en 10 minutos. Si no lo ves, revisa el correo no deseado.</p>
      </div>
      <div className="max-w-xs">
        <label htmlFor="cliente-codigo" className="etiqueta">Código</label>
        <input id="cliente-codigo" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 números" maxLength={6} autoFocus className="campo text-center text-2xl tracking-[.5em]" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {aviso && <p role="status" className="text-sm text-emerald-200">{aviso}</p>}
      <button type="submit" disabled={ocupado} className="boton">{ocupado ? "Un momento…" : "Confirmar"}</button>
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
        <button type="button" disabled={ocupado} className="text-champagne underline-offset-4 hover:underline" onClick={() => void reenviar()}>Enviar otro código</button>
        <button type="button" disabled={ocupado} className="text-niebla underline-offset-4 hover:underline" onClick={() => { setPaso("datos"); setError(""); setAviso(""); }}>Cambiar correo</button>
      </div>
    </form>
  );

  return (
    <form onSubmit={pedir} className="mb-8 max-w-2xl space-y-5 rounded-2xl border border-champagne/30 bg-carbon p-5 sm:p-6">
      <div>
        <h3 className="font-display text-2xl">Regístrate para escribir tu reseña</h3>
        <p className="mt-1 text-sm text-niebla">Solo tu alias aparece en la página. Tu correo es privado y te enviaremos un código para confirmarlo.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cliente-alias" className="etiqueta">Alias</label>
          <input id="cliente-alias" name="alias" required minLength={L.aliasMin} maxLength={L.aliasMax} autoComplete="nickname" autoFocus className="campo" value={datos.alias} onChange={(e) => cambiar({ alias: e.target.value })} />
        </div>
        <div>
          <label htmlFor="cliente-correo" className="etiqueta">Correo</label>
          <input id="cliente-correo" name="correo" type="email" required maxLength={160} autoComplete="email" className="campo" value={datos.correo} onChange={(e) => cambiar({ correo: e.target.value })} />
        </div>
      </div>
      <div className="hidden" aria-hidden="true">
        <label>Sitio web<input name="sitio" tabIndex={-1} autoComplete="off" value={datos.sitio} onChange={(e) => cambiar({ sitio: e.target.value })} /></label>
      </div>
      <label className="flex items-start gap-3 text-sm text-niebla">
        <input type="checkbox" name="acepto" required checked={datos.acepto} onChange={(e) => cambiar({ acepto: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" />
        <span>Soy mayor de 18 años y autorizo el uso de mis datos según la <a href="/privacidad" target="_blank" className="text-champagne underline">Política de privacidad</a>.</span>
      </label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={ocupado} className="boton">{ocupado ? "Enviando código…" : "Registrarme"}</button>
        <button type="button" className="boton-linea" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
