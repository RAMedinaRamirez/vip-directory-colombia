import Link from "next/link";
import type { ResenaPublica } from "@/data/resenas";
import { Estrellas } from "./Estrellas";

/** Una reseña publicada. Con `perfil` muestra además de qué modelo es. */
export default function TarjetaResena({ resena, perfil }: { resena: ResenaPublica; perfil?: { slug: string; nombre: string; ciudad: string } }) {
  return (
    <li className="flex flex-col rounded-2xl border border-grafito bg-carbon p-5">
      <div className="flex items-center justify-between gap-3">
        <Estrellas valor={resena.calificacion} />
        <time dateTime={resena.creado} className="text-xs text-niebla">
          {new Date(resena.creado).toLocaleDateString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium" })}
        </time>
      </div>
      <p className="mt-3 leading-relaxed break-words whitespace-pre-line text-marfil/90">{resena.texto}</p>
      <p className="mt-auto pt-4 text-sm text-niebla">
        <span className="break-words">{resena.autor}</span>
        {perfil && (
          <> sobre <Link href={`/modelos/${perfil.slug}#resenas`} className="text-champagne hover:underline">{perfil.nombre}</Link>, {perfil.ciudad}</>
        )}
      </p>
    </li>
  );
}
