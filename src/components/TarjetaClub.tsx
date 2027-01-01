import Link from "next/link";
import { RUTA_CLUBES, textoTipo, type ClubPublico } from "@/data/clubes";

/** Anuncio de un club o reservado. Toda la tarjeta abre su página. */
export default function TarjetaClub({ club: c }: { club: ClubPublico }) {
  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-grafito bg-carbon p-5 transition focus-within:border-champagne hover:border-champagne/60">
      <p className="self-start rounded-full border border-champagne/50 px-3 py-0.5 font-label text-xs tracking-wide text-champagne">{textoTipo(c.tipo)}</p>
      <h2 className="mt-3 font-display text-2xl leading-tight break-words">
        <Link href={`${RUTA_CLUBES}/${c.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']">{c.nombre}</Link>
      </h2>
      <p className="mt-1 text-sm text-niebla">{c.ciudad}, {c.departamento}</p>
      <p className="mt-4 line-clamp-4 text-sm leading-relaxed break-words whitespace-pre-line text-niebla">{c.descripcion}</p>
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex gap-2"><dt className="shrink-0 text-niebla">Dirección:</dt><dd className="min-w-0 break-words">{c.direccion}</dd></div>
        {c.horario && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Horario:</dt><dd className="min-w-0 break-words">{c.horario}</dd></div>}
      </dl>
      <span aria-hidden="true" className="mt-auto pt-5 text-right font-label text-sm text-champagne">Ver lugar →</span>
    </article>
  );
}
