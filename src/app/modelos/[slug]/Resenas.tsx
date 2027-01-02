"use client";

import { useEffect, useState } from "react";
import { Estrellas } from "@/components/Estrellas";
import TarjetaResena from "@/components/TarjetaResena";
import RegistroCliente, { type IngresoGoogle } from "./RegistroCliente";
import { avisarSesion } from "@/lib/useSesion";
import { LIMITES_RESENA as L, resumen, type ResenaPublica } from "@/data/resenas";

const POR_TANDA = 6;
const nombresNota = ["", "Mala", "Regular", "Buena", "Muy buena", "Excelente"];

export default function Resenas({ slug, nombre, lista, aliasInicial, google }: { slug: string; nombre: string; lista: ResenaPublica[]; aliasInicial: string | null; google?: IngresoGoogle }) {
  const [alias, setAlias] = useState(aliasInicial);
  const [abierto, setAbierto] = useState(!!google?.vuelta);
  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [visibles, setVisibles] = useState(POR_TANDA);
  const r = resumen(lista);

  // Al volver de Google se abre el formulario; se baja hasta él y se limpia la dirección para que al recargar no se repita.
  useEffect(() => {
    if (!google?.vuelta) return;
    window.history.replaceState(null, "", `${window.location.pathname}#resenas`);
    document.getElementById("resenas")?.scrollIntoView();
  }, [google?.vuelta]);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nota) return setError("Elige una calificación de 1 a 5 estrellas.");
    setEnviando(true);
    setError("");
    try {
      const res = await fetch("/api/resenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, calificacion: nota, texto }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setEnviado(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo enviar. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function salir() {
    setError("");
    try {
      const res = await fetch("/api/clientes", { method: "DELETE" });
      if (!res.ok) throw new Error();
      setAlias(null);
      avisarSesion();
    } catch {
      setError("No se pudo salir. Intenta de nuevo.");
    }
  }

  return (
    <section id="resenas" className="mt-20 scroll-mt-24">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-grafito pb-4">
        <div>
          <h2 className="font-display text-3xl">Reseñas de {nombre}</h2>
          {r.total > 0 && (
            <p className="mt-2 flex items-center gap-2 text-niebla">
              <Estrellas valor={r.promedio} className="text-lg" /> {r.texto} de 5 · {r.total} {r.total === 1 ? "reseña" : "reseñas"}
            </p>
          )}
        </div>
        {!abierto && !enviado && <button type="button" className="boton" onClick={() => setAbierto(true)}>Escribir una reseña</button>}
      </div>

      {enviado && (
        <p role="status" className="mb-6 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-5 py-4 text-emerald-200">
          Gracias. Recibimos tu reseña y la leeremos antes de publicarla.
        </p>
      )}

      {abierto && !alias && <RegistroCliente slug={slug} google={google} onListo={(a) => { setAlias(a); avisarSesion(); }} onCancelar={() => setAbierto(false)} />}

      {abierto && alias && !enviado && (
        <form onSubmit={enviar} className="mb-8 max-w-2xl space-y-5 rounded-2xl border border-champagne/30 bg-carbon p-5 sm:p-6">
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-niebla">
            <span className="break-words">Escribes como <strong className="text-marfil">{alias}</strong></span>
            <button type="button" className="text-champagne underline-offset-4 hover:underline" onClick={() => void salir()}>Salir</button>
          </p>
          <fieldset>
            <legend className="etiqueta">Tu calificación</legend>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className={`cursor-pointer rounded px-1 text-4xl leading-none transition has-focus-visible:outline-2 has-focus-visible:outline-champagne ${n <= nota ? "text-champagne" : "text-niebla/40 hover:text-champagne/60"}`}>
                  <input type="radio" name="calificacion" value={n} checked={nota === n} onChange={() => { setNota(n); setError(""); }} className="sr-only" />
                  <span aria-hidden="true">★</span>
                  <span className="sr-only">{n} de 5, {nombresNota[n]}</span>
                </label>
              ))}
              <span aria-hidden="true" className="ml-3 text-sm text-niebla">{nombresNota[nota]}</span>
            </div>
          </fieldset>
          <div>
            <label htmlFor="resena-texto" className="etiqueta">Tu reseña</label>
            <textarea id="resena-texto" required minLength={L.textoMin} maxLength={L.textoMax} rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} aria-describedby="resena-ayuda" className="campo" />
            <p id="resena-ayuda" className="mt-1.5 flex justify-between gap-4 text-xs text-niebla">
              <span>Habla del trato y la puntualidad. Sin nombres reales, teléfonos, insultos ni detalles sexuales.</span>
              <span className="shrink-0 tabular-nums">{texto.length}/{L.textoMax}</span>
            </p>
          </div>
          <p className="text-sm text-niebla">Al enviarla confirmas que tu reseña es real y autorizas publicarla con tu alias.</p>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={enviando} className="boton">{enviando ? "Enviando…" : "Enviar reseña"}</button>
            <button type="button" className="boton-linea" onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {lista.length === 0 ? (
        !abierto && !enviado && <p className="text-niebla">Todavía no hay reseñas. Si ya conoces a {nombre}, escribe la primera.</p>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {lista.slice(0, visibles).map((x) => <TarjetaResena key={x.id} resena={x} />)}
          </ul>
          {lista.length > visibles && (
            <button type="button" className="boton-linea mt-6" onClick={() => setVisibles(visibles + POR_TANDA)}>Ver más reseñas</button>
          )}
        </>
      )}
    </section>
  );
}
