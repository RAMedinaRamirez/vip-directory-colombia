"use client";

import { useState } from "react";

const motivos = [
  "Posible persona menor de edad",
  "Suplantación de identidad",
  "Fotos o videos publicados sin consentimiento",
  "Contenido que incumple las políticas",
  "Datos personales expuestos",
  "Soy la persona del perfil y quiero eliminarlo",
  "Otro motivo",
];

export default function Reportar({ nombre, slug }: { nombre: string; slug: string }) {
  const [abierto, setAbierto] = useState(false);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, motivo: f.get("motivo"), detalle: f.get("detalle"), contacto: f.get("contacto") }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setEnviado(d.codigo);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo enviar. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mt-6 border-t border-grafito pt-5">
      <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className="font-label text-sm tracking-wider text-niebla underline-offset-4 hover:text-champagne hover:underline">
        Reportar perfil · denunciar contenido · solicitar eliminación
      </button>
      {abierto && (
        <div className="mt-4 rounded-xl border border-grafito bg-carbon p-5">
          {enviado ? (
            <p className="leading-relaxed text-niebla">
              Recibimos tu reporte <strong className="text-champagne">{enviado}</strong>. El equipo de moderación lo revisará. Los reportes de
              posibles menores, suplantación o contenido sin consentimiento ocultan el perfil mientras se revisan.
            </p>
          ) : (
            <form onSubmit={enviar} className="space-y-4">
              <p className="text-sm text-niebla">Reporte sobre el perfil de <strong className="text-marfil">{nombre}</strong>.</p>
              <div>
                <label htmlFor="motivo" className="etiqueta">Motivo</label>
                <select id="motivo" name="motivo" required className="campo" defaultValue="">
                  <option value="" disabled>Elige un motivo</option>
                  {motivos.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="detalle" className="etiqueta">Detalles (opcional)</label>
                <textarea id="detalle" name="detalle" rows={3} maxLength={1000} className="campo" />
              </div>
              <div>
                <label htmlFor="correo-rep" className="etiqueta">Correo para seguimiento (opcional)</label>
                <input id="correo-rep" name="contacto" type="email" className="campo" />
              </div>
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={enviando} className="boton w-full">{enviando ? "Enviando…" : "Enviar reporte"}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
