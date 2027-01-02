import type { FotosPublicas } from "@/data/negocios";

/** Fotos aprobadas de un negocio: la fachada en grande y las demás en cuadrícula. */
export default function FotosNegocio({ nombre, fachada, fotos = [] }: FotosPublicas & { nombre: string }) {
  if (!fachada && !fotos.length) return null;
  return (
    <section className="mt-10" aria-label={`Fotos de ${nombre}`}>
      {fachada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fachada} alt={`Fachada de ${nombre}`} className="max-h-[28rem] w-full rounded-2xl border border-grafito object-cover" />
      )}
      {fotos.length > 0 && (
        <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${fachada ? "mt-3" : ""}`}>
          {fotos.map((f, i) => (
            <li key={f}>
              <a href={f} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-grafito transition hover:border-champagne">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f} alt={`Foto ${i + 1} de ${nombre}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
