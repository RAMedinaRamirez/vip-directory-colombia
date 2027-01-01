import Link from "next/link";
import type { Perfil } from "@/data/perfiles";
import FotoMarcador from "./FotoMarcador";
import { InsigniaFundadora, InsigniaPlan, InsigniaVerificado } from "./Insignias";

/** `compacta`: para cuadrículas de muchas columnas, donde la tarjeta mide unos 160 a 200 px también en el computador. */
export default function TarjetaPerfil({ perfil, grande = false, compacta = false }: { perfil: Perfil; grande?: boolean; compacta?: boolean }) {
  return (
    <Link
      href={`/modelos/${perfil.slug}`}
      className="group block overflow-hidden rounded-xl border border-grafito/80 bg-carbon transition hover:-translate-y-0.5 hover:border-champagne/60 focus-visible:outline-2 focus-visible:outline-champagne"
    >
      <div className="relative">
        <FotoMarcador src={perfil.foto} mini={perfil.fotoMini} marcada={perfil.fotoMarcada} chica tono={perfil.tono} nombre={perfil.nombre} className={grande ? "aspect-[4/5]" : "aspect-[3/4]"} />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <InsigniaPlan plan={perfil.plan} />
          <InsigniaFundadora fundadora={perfil.fundadora} />
          <InsigniaVerificado verificado={perfil.verificado} />
        </div>
        <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-onix via-onix/70 to-transparent p-3 pt-12 ${compacta ? "" : "sm:p-4"}`}>
          <h3 className={`font-display text-xl leading-tight group-hover:text-champagne-claro ${compacta ? "" : "sm:text-2xl"}`}>{perfil.nombre}</h3>
          <p className="mt-0.5 text-sm text-niebla">
            {perfil.edad} años · {perfil.ciudad}
          </p>
        </div>
      </div>
      <div className={`flex items-center justify-between gap-2 px-3 py-3 font-label text-[11px] tracking-wider text-niebla uppercase ${compacta ? "" : "sm:px-4 sm:text-xs"}`}>
        <span className="truncate">{perfil.fotos} fotos{perfil.videos > 0 ? ` · ${perfil.videos} videos` : ""}</span>
        <span className="shrink-0 text-champagne transition group-hover:translate-x-0.5">{!compacta && <span className="hidden sm:inline">Ver perfil </span>}→</span>
      </div>
    </Link>
  );
}
