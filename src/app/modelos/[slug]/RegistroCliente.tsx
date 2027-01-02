"use client";

import { useState } from "react";
import { LIMITES_RESENA as L } from "@/data/resenas";

/** `vuelta`: cómo regresó de Google. "alias": correo confirmado, falta el alias. "error": no se completó. */
export type IngresoGoogle = { activo: boolean; vuelta?: string };
type Datos = { alias: string; correo: string; acepto: boolean; sitio: string };

async function llamar(method: "POST" | "PUT", cuerpo: object, ruta = "/api/clientes") {
  const res = await fetch(ruta, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error);
  return d;
}

function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Registro del cliente dentro de la sección de reseñas: correo confirmado (con Google o con un código) y un alias. */
export default function RegistroCliente({ slug, google, onListo, onCancelar }: { slug: string; google?: IngresoGoogle; onListo: (alias: string) => void; onCancelar: () => void }) {
  const [datos, setDatos] = useState<Datos>({ alias: "", correo: "", acepto: false, sitio: "" });
  const [paso, setPaso] = useState<"datos" | "codigo" | "google">(google?.vuelta === "alias" ? "google" : "datos");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(google?.vuelta === "error" ? "No se completó el ingreso con Google. Intenta de nuevo o usa tu correo." : "");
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
  const terminarGoogle = (e: React.FormEvent) => {
    e.preventDefault();
    void hacer(async () => onListo((await llamar("POST", { alias: datos.alias, acepto: datos.acepto }, "/api/clientes/google")).alias));
  };
  const reenviar = () => hacer(async () => {
    await llamar("POST", datos);
    setCodigo("");
    setAviso("Te enviamos un código nuevo. El anterior ya no sirve.");
  });

  const campoAlias = (
    <div>
      <label htmlFor="cliente-alias" className="etiqueta">Alias</label>
      <input id="cliente-alias" name="alias" required minLength={L.aliasMin} maxLength={L.aliasMax} autoComplete="nickname" autoFocus className="campo" value={datos.alias} onChange={(e) => cambiar({ alias: e.target.value })} />
    </div>
  );
  const casilla = (
    <label className="flex items-start gap-3 text-sm text-niebla">
      <input type="checkbox" name="acepto" required checked={datos.acepto} onChange={(e) => cambiar({ acepto: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" />
      <span>Soy mayor de 18 años y autorizo el uso de mis datos según la <a href="/privacidad" target="_blank" className="text-champagne underline">Política de privacidad</a>.</span>
    </label>
  );

  if (paso === "google") return (
    <form onSubmit={terminarGoogle} className="mb-8 max-w-2xl space-y-5 rounded-2xl border border-champagne/30 bg-carbon p-5 sm:p-6">
      <div>
        <h3 className="font-display text-2xl">Elige tu alias</h3>
        <p className="mt-1 text-sm text-niebla">Google confirmó tu correo. En la página solo aparece este alias, nunca tu correo ni tu nombre de Google.</p>
      </div>
      <div className="max-w-xs">{campoAlias}</div>
      {casilla}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={ocupado} className="boton">{ocupado ? "Un momento…" : "Continuar"}</button>
        <button type="button" disabled={ocupado} className="boton-linea" onClick={() => { setPaso("datos"); setError(""); }}>Usar otro correo</button>
      </div>
    </form>
  );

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
        <p className="mt-1 text-sm text-niebla">Solo tu alias aparece en la página. Tu correo es privado{google?.activo ? "." : " y te enviaremos un código para confirmarlo."}</p>
      </div>
      {google?.activo && (
        <div className="space-y-5">
          <div>
            {/* Enlace normal, no <Link>: sale del sitio y no se debe precargar. */}
            <a href={`/api/clientes/google?perfil=${encodeURIComponent(slug)}`} rel="nofollow" className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3 font-medium text-[#1f1f1f] transition hover:bg-[#f2f2f2] sm:w-auto sm:max-w-xs">
              <LogoGoogle /> Continuar con Google
            </a>
            <p className="mt-2 text-xs text-niebla">Solo recibimos tu correo. Google sabrá que usaste tu cuenta en este sitio.</p>
          </div>
          <p className="flex items-center gap-4 text-sm text-niebla before:h-px before:flex-1 before:bg-grafito after:h-px after:flex-1 after:bg-grafito">o con un código a tu correo</p>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {campoAlias}
        <div>
          <label htmlFor="cliente-correo" className="etiqueta">Correo</label>
          <input id="cliente-correo" name="correo" type="email" required maxLength={160} autoComplete="email" className="campo" value={datos.correo} onChange={(e) => cambiar({ correo: e.target.value })} />
        </div>
      </div>
      <div className="hidden" aria-hidden="true">
        <label>Sitio web<input name="sitio" tabIndex={-1} autoComplete="off" value={datos.sitio} onChange={(e) => cambiar({ sitio: e.target.value })} /></label>
      </div>
      {casilla}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={ocupado} className="boton">{ocupado ? "Enviando código…" : "Registrarme"}</button>
        <button type="button" className="boton-linea" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
