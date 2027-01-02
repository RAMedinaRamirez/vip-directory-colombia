import type { FotoNegocio, TablaNegocio } from "@/data/negocios";
import { urlFoto } from "@/lib/servidor/negocios";
import { aprobarFotos, quitarFoto } from "./fotosNegocio";

/** Fotos de un negocio en el panel, con lo que falta por aprobar. */
export default function FotosAdmin({ tabla, id, fotos = [] }: { tabla: TablaNegocio; id: string; fotos?: FotoNegocio[] }) {
  if (!fotos.length) return null;
  const pendientes = fotos.filter((f) => !f.aprobada).length;
  const ocultos = (foto?: string) => (
    <>
      <input type="hidden" name="tabla" value={tabla} />
      <input type="hidden" name="id" value={id} />
      {foto && <input type="hidden" name="foto" value={foto} />}
    </>
  );
  return (
    <section aria-label="Fotos">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-label text-sm">{pendientes ? <span className="text-champagne">Fotos por aprobar: {pendientes}</span> : "Fotos aprobadas"}</h3>
        {pendientes > 1 && <form action={aprobarFotos}>{ocultos()}<button type="submit" className="boton-linea">Aprobar todas</button></form>}
      </div>
      {pendientes > 0 && <p className="mt-1 text-sm text-niebla">No se ven en la página hasta que las apruebes. Quita las que muestren personas.</p>}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fotos.map((f) => (
          <li key={f.id} className={`overflow-hidden rounded-xl border ${f.aprobada ? "border-grafito" : "border-champagne/60"}`}>
            <a href={urlFoto(tabla, id, f.id)} target="_blank" rel="noopener">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlFoto(tabla, id, f.id)} alt={f.tipo === "fachada" ? "Fachada" : "Foto del negocio"} className="aspect-[4/3] w-full object-cover" />
            </a>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 p-2 text-sm">
              <span className="w-full text-niebla">{f.tipo === "fachada" ? "Fachada" : "Negocio"} · {f.aprobada ? "aprobada" : "por aprobar"}</span>
              {!f.aprobada && <form action={aprobarFotos}>{ocultos(f.id)}<button type="submit" className="min-h-8 text-champagne hover:underline">Aprobar</button></form>}
              <form action={quitarFoto}>{ocultos(f.id)}<button type="submit" className="min-h-8 text-red-300 hover:underline">Quitar</button></form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
