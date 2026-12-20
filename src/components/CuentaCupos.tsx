"use client";

import Link from "next/link";
import { TRAMOS_FUNDADORAS } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";
import { useCupos } from "@/lib/useCupos";

/** Barra con un segmento por tramo ($300.000, $200.000, $100.000), llenándose a medida que se usan cupos. */
export function BarraTramos({ usados }: { usados: number }) {
  return (
    <span className="flex min-w-40 flex-1 gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={TRAMOS_FUNDADORAS.at(-1)!.hasta} aria-valuenow={usados} aria-label="Cupos Fundadoras usados">
      {TRAMOS_FUNDADORAS.map((t, i) => {
        const desde = i ? TRAMOS_FUNDADORAS[i - 1].hasta : 0;
        const lleno = Math.min(1, Math.max(0, (usados - desde) / (t.hasta - desde)));
        return (
          <span key={t.hasta} className="block h-1.5 min-w-5 flex-1 overflow-hidden rounded-full bg-grafito" title={`Cupos ${desde + 1} a ${t.hasta}: ${formatoCOP(t.creditos)}`}>
            <span className="block h-full rounded-full bg-gradient-to-r from-oro to-champagne-claro" style={{ width: `${lleno * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

/** Cuenta regresiva de cupos Fundadoras del tramo vigente. */
export default function CuentaCupos({ className = "" }: { className?: string }) {
  const cupos = useCupos();
  if (!cupos) return null;
  if (cupos.quedan === 0) {
    return <p className={`font-label text-xs tracking-widest text-niebla uppercase ${className}`}>Los cupos con créditos de regalo se agotaron</p>;
  }
  return (
    <Link href="/publica-gratis" className={`group flex flex-wrap items-center gap-x-3 gap-y-1.5 ${className}`}>
      <span className="font-label text-xs tracking-wider text-champagne uppercase sm:whitespace-nowrap">
        Quedan <strong className="text-sm text-champagne-claro tabular-nums">{cupos.quedanTramo}</strong> cupos con {formatoCOP(cupos.creditos)}
        {cupos.creditosSiguiente > 0 && <span className="text-niebla normal-case group-hover:text-marfil"> · luego {formatoCOP(cupos.creditosSiguiente)}</span>}
      </span>
      <BarraTramos usados={cupos.usados} />
    </Link>
  );
}
