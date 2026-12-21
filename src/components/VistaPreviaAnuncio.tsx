import type { TipoProducto } from "@/data/creditos";

const leyenda: Record<TipoProducto, string> = {
  estado: "Tu foto en los círculos de arriba del inicio",
  portada: "Tu tarjeta entre las primeras del inicio",
  premium: "Etiqueta Premium y arriba en búsquedas y en tu ciudad",
  vip: "Primer lugar con etiqueta VIP, en portada y búsquedas",
};

/**
 * Miniatura de la página que muestra, en dorado, dónde aparece el anuncio de cada servicio.
 * Es un dibujo con cajas (no una captura) para que se lea bien en cualquier tamaño.
 */
export default function VistaPreviaAnuncio({ tipo }: { tipo: TipoProducto }) {
  const esEstado = tipo === "estado";
  const destacada = tipo === "portada" || tipo === "vip";
  const etiqueta = tipo === "vip" ? "VIP" : tipo === "premium" ? "Premium" : "";
  // Posición de "tu" tarjeta en la cuadrícula de 8.
  const tuya = tipo === "premium" ? 2 : 0;

  return (
    <figure className="mt-4" aria-label={`Vista previa: ${leyenda[tipo]}`}>
      <div className="overflow-hidden rounded-xl border border-grafito bg-onix p-2.5" aria-hidden="true">
        {/* Barra superior */}
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-6 rounded-full bg-grafito" />
          <span className="ml-auto h-1.5 w-10 rounded-full bg-grafito" />
          <span className="h-2.5 w-8 rounded-full bg-champagne/30" />
        </div>
        {/* Estados */}
        <div className="mt-2 flex gap-1.5">
          {Array.from({ length: 8 }, (_, i) => {
            const mia = esEstado && i === 1;
            return (
              <span
                key={i}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-label text-[7px] font-semibold text-onix ${mia ? "bg-gradient-to-b from-champagne-claro to-champagne ring-2 ring-champagne-claro ring-offset-1 ring-offset-onix" : "border border-grafito bg-carbon"}`}
              >
                {mia ? "TÚ" : null}
              </span>
            );
          })}
        </div>
        {/* Tarjetas */}
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {Array.from({ length: 8 }, (_, i) => {
            const mia = !esEstado && i === tuya;
            const otraPremium = tipo === "premium" && i < 2;
            return (
              <span
                key={i}
                className={`relative flex h-9 flex-col items-start justify-between rounded-md p-0.5 ${
                  mia ? `bg-gradient-to-b from-champagne to-oro ${destacada ? "ring-2 ring-champagne-claro" : ""}` : otraPremium ? "bg-grafito" : "bg-carbon"
                }`}
              >
                {mia && etiqueta ? (
                  <span className="rounded-sm bg-onix px-1 font-label text-[7px] leading-3 tracking-wider text-champagne uppercase">{etiqueta}</span>
                ) : <span />}
                {mia && <span className="self-end pr-0.5 font-label text-[8px] leading-3 font-semibold text-onix">TÚ</span>}
              </span>
            );
          })}
        </div>
      </div>
      <figcaption className="mt-1.5 flex items-center gap-1.5 text-xs text-niebla">
        <span className="h-2 w-2 shrink-0 rounded-full bg-champagne" aria-hidden="true" />
        Así te ven: {leyenda[tipo].charAt(0).toLowerCase() + leyenda[tipo].slice(1)}
      </figcaption>
    </figure>
  );
}
