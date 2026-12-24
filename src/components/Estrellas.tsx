/** Calificación en estrellas (acepta decimales para los promedios). */
export function Estrellas({ valor, className = "" }: { valor: number; className?: string }) {
  return (
    <span role="img" aria-label={`${valor.toFixed(1).replace(".", ",").replace(",0", "")} de 5 estrellas`} className={`relative inline-block leading-none tracking-[.15em] whitespace-nowrap text-grafito ${className}`}>
      <span aria-hidden="true">★★★★★</span>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 overflow-hidden text-champagne" style={{ width: `${(valor / 5) * 100}%` }}>★★★★★</span>
    </span>
  );
}
