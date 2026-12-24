import MarcaEncima from "./MarcaEncima";

/**
 * Fotografía de marcador (sin imágenes reales). En producción se reemplaza
 * por la foto principal aprobada por moderación, servida desde S3/CDN.
 */
export default function FotoMarcador({
  tono,
  nombre,
  className = "",
  indice = 0,
  src,
  mini,
  marcada = true,
  chica = false,
  prioridad = false,
}: {
  tono: number;
  nombre: string;
  className?: string;
  indice?: number;
  /** Foto real aprobada; si no hay, se dibuja el marcador. */
  src?: string;
  /** Versión pequeña: se ve de inmediato mientras llega la grande. */
  mini?: string;
  /** La foto ya trae la marca de agua grabada; si no, se pone encima. */
  marcada?: boolean;
  /** Mostrar solo la versión pequeña (tarjetas, círculos). */
  chica?: boolean;
  /** Foto principal de la página: se pide antes que las demás. */
  prioridad?: boolean;
}) {
  if (src) {
    return (
      <div data-protegido="" className={`relative overflow-hidden bg-carbon bg-cover bg-center ${className}`} style={mini && !chica ? { backgroundImage: `url("${mini}")` } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={chica && mini ? mini : src}
          alt={`Foto de ${nombre}`}
          loading={prioridad ? "eager" : "lazy"}
          fetchPriority={prioridad ? "high" : "auto"}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {!marcada && <MarcaEncima />}
      </div>
    );
  }
  const t = (tono + indice * 18) % 360;
  const iniciales = nombre.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div
      className={`relative overflow-hidden bg-carbon ${className}`}
      style={{
        backgroundImage: `radial-gradient(120% 80% at 30% 15%, hsl(${t} 28% 34% / .9), transparent 60%), radial-gradient(90% 70% at 85% 90%, hsl(${(t + 30) % 360} 30% 22%), transparent 70%), linear-gradient(160deg, #1d1c1f, #0b0b0c)`,
      }}
      role="img"
      aria-label={`Foto de ejemplo de ${nombre}`}
    >
      <svg viewBox="0 0 100 130" className="absolute inset-x-0 bottom-0 mx-auto h-[82%] w-auto opacity-35" aria-hidden="true">
        <defs>
          <linearGradient id={`g-${t}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E9DCC2" stopOpacity=".55" />
            <stop offset="1" stopColor="#E9DCC2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="38" rx="17" ry="20" fill={`url(#g-${t})`} />
        <path d="M14 130 C16 92 30 72 50 72 C70 72 84 92 86 130 Z" fill={`url(#g-${t})`} />
      </svg>
      <span className="absolute top-3 right-4 font-display text-sm text-champagne-claro/50 italic">{iniciales}</span>
    </div>
  );
}
