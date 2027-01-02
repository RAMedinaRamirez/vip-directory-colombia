import Link from "next/link";
import { RUTA_CLUBES, textoTipo, type DatosClub } from "@/data/clubes";

type Vista = Omit<Partial<DatosClub>, "tipo"> & { tipo?: DatosClub["tipo"]; logo?: string; fachada?: string; slug?: string };

/** Anuncio de un club o reservado. Con `slug`, toda la tarjeta abre su página; sin él es solo la vista previa (formulario y panel). */
export default function TarjetaClub({ club: c }: { club: Vista }) {
  const lugar = [c.ciudad, c.departamento].filter(Boolean).join(", ");
  return (
    <article className={`relative flex h-full flex-col rounded-2xl border border-grafito bg-carbon p-5 ${c.slug ? "transition focus-within:border-champagne hover:border-champagne/60" : ""}`}>
      {c.fachada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.fachada} alt="" loading="lazy" className="mb-4 aspect-video w-full rounded-xl border border-grafito object-cover" />
      )}
      <div className="flex items-center gap-4">
        {c.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.logo} alt={`Logo de ${c.nombre || "el lugar"}`} className="h-20 w-20 shrink-0 rounded-xl border border-grafito bg-onix object-contain" />
        )}
        <div className="min-w-0">
          {c.tipo && <p className="inline-block rounded-full border border-champagne/50 px-3 py-0.5 font-label text-xs tracking-wide text-champagne">{textoTipo(c.tipo)}</p>}
          <h2 className="mt-2 font-display text-2xl leading-tight break-words">
            {c.slug ? <Link href={`${RUTA_CLUBES}/${c.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']">{c.nombre}</Link> : c.nombre || "Nombre del lugar"}
          </h2>
          <p className="mt-1 text-sm text-niebla">{lugar || "Ciudad"}</p>
        </div>
      </div>
      <p className={`mt-4 text-sm leading-relaxed break-words whitespace-pre-line text-niebla ${c.slug ? "line-clamp-4" : ""}`}>{c.descripcion || "Aquí aparece la descripción del lugar."}</p>
      <dl className="mt-4 space-y-1.5 text-sm">
        {c.direccion && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Dirección:</dt><dd className="min-w-0 break-words">{c.direccion}</dd></div>}
        {c.horario && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Horario:</dt><dd className="min-w-0 break-words">{c.horario}</dd></div>}
      </dl>
      {c.slug && <span aria-hidden="true" className="mt-auto pt-5 text-right font-label text-sm text-champagne">Ver lugar →</span>}
    </article>
  );
}
