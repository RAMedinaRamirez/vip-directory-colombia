"use client";

import { useState } from "react";

/** Interruptor con el que la modelo decide si recibe reseñas. Se guarda al instante. */
export default function PreferenciaResenas({ inicial }: { inicial: boolean }) {
  const [acepta, setAcepta] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  async function cambiar(nuevo: boolean) {
    setAcepta(nuevo);
    setGuardando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/cuenta/resenas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acepta: nuevo }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setAviso({ ok: true, texto: nuevo ? "Listo. Tu perfil recibe reseñas." : "Listo. Tu perfil ya no muestra ni recibe reseñas." });
    } catch (e) {
      setAcepta(!nuevo);
      setAviso({ ok: false, texto: e instanceof Error && e.message ? e.message : "No se pudo guardar. Intenta de nuevo." });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section id="resenas" className="mt-8 scroll-mt-24 rounded-2xl border border-grafito bg-carbon p-5 sm:p-6">
      <h2 className="font-display text-2xl">Reseñas de clientes</h2>
      <label className="mt-3 flex items-start gap-3">
        <input type="checkbox" role="switch" checked={acepta} disabled={guardando} onChange={(e) => void cambiar(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-champagne" />
        <span>
          Permitir reseñas en mi perfil
          <span className="mt-1 block text-sm text-niebla">Nuestro equipo lee cada reseña antes de publicarla. Si lo desactivas, también se ocultan las que ya tienes. Este cambio se aplica al instante.</span>
        </span>
      </label>
      {aviso && <p role={aviso.ok ? "status" : "alert"} className={`mt-3 text-sm ${aviso.ok ? "text-emerald-300" : "text-red-300"}`}>{aviso.texto}</p>}
    </section>
  );
}
