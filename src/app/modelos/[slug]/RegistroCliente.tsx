"use client";

import { useState } from "react";
import { LIMITES_RESENA as L } from "@/data/resenas";

/** Registro del cliente dentro de la sección de reseñas: solo alias y correo. */
export default function RegistroCliente({ onListo, onCancelar }: { onListo: (alias: string) => void; onCancelar: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError("");
    try {
      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alias: f.get("alias"), correo: f.get("correo"), acepto: f.get("acepto") === "si", sitio: f.get("sitio") }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      onListo(d.alias);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo completar el registro. Intenta de nuevo.");
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mb-8 max-w-2xl space-y-5 rounded-2xl border border-champagne/30 bg-carbon p-5 sm:p-6">
      <div>
        <h3 className="font-display text-2xl">Regístrate para escribir tu reseña</h3>
        <p className="mt-1 text-sm text-niebla">Solo tu alias aparece en la página. Tu correo es privado.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cliente-alias" className="etiqueta">Alias</label>
          <input id="cliente-alias" name="alias" required minLength={L.aliasMin} maxLength={L.aliasMax} autoComplete="nickname" autoFocus className="campo" />
        </div>
        <div>
          <label htmlFor="cliente-correo" className="etiqueta">Correo</label>
          <input id="cliente-correo" name="correo" type="email" required maxLength={160} autoComplete="email" className="campo" />
        </div>
      </div>
      <div className="hidden" aria-hidden="true">
        <label>Sitio web<input name="sitio" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="flex items-start gap-3 text-sm text-niebla">
        <input type="checkbox" name="acepto" value="si" required className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" />
        <span>Soy mayor de 18 años y autorizo el uso de mis datos según la <a href="/privacidad" target="_blank" className="text-champagne underline">Política de privacidad</a>.</span>
      </label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={enviando} className="boton">{enviando ? "Registrando…" : "Registrarme"}</button>
        <button type="button" className="boton-linea" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
