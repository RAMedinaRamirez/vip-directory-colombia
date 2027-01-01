import { planes } from "@/data/pagos";
import { formatoCOP } from "@/lib/slug";

/** Fila, Gratis, Premium, VIP. */
const comparacion: [string, ...(string | boolean)[]][] = [
  ["Perfil verificado y publicado", true, true, true],
  ["Fotos y videos", "6 fotos", "15 fotos y 2 videos", "20 fotos y 5 videos"],
  ["Etiqueta en tu perfil", false, "Premium", "VIP"],
  ["Lugar en búsquedas y en tu ciudad", "Normal", "Destacado", "Primeros lugares"],
  ["Aparecer en portada", false, false, true],
  ["Estadísticas de visitas", false, true, "Avanzadas"],
];

/** Tabla Gratis, Premium y VIP. Los planes solo se ven dentro de Mi perfil. */
export default function ComparacionPlanes({ className = "" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="comparar">
      <h2 id="comparar" className="text-center font-display text-3xl">Compara Gratis, Premium y VIP</h2>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-grafito">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-carbon">
            <tr>
              <th scope="col" className="px-4 py-3 font-label text-xs tracking-widest text-niebla uppercase">Incluye</th>
              {planes.map((p) => (
                <th key={p.id} scope="col" className={`px-4 py-3 text-center font-display text-xl ${p.id === "vip" ? "text-champagne" : ""}`}>
                  {p.nombre}
                  <span className="block font-label text-xs font-normal text-niebla">{p.mensual ? `${formatoCOP(p.mensual)} / 30 días` : "Siempre gratis"}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-grafito">
            {comparacion.map(([fila, ...valores]) => (
              <tr key={fila}>
                <th scope="row" className="px-4 py-3 font-normal">{fila}</th>
                {valores.map((v, i) => (
                  <td key={i} className="px-4 py-3 text-center">
                    {v === true ? <span className="text-champagne" aria-label="Sí">✓</span> : v === false ? <span className="text-grafito" aria-label="No">—</span> : <span className="text-niebla">{v}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
