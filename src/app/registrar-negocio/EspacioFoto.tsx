"use client";

export interface Imagen { archivo: Blob; url: string }

/** Cuadro para elegir una foto: vacío invita a subirla; lleno la muestra con la opción de quitarla. */
export default function EspacioFoto({ titulo, imagen, varias = false, ancho = false, onElegir, onQuitar }: {
  titulo: string; imagen?: Imagen | null; varias?: boolean; ancho?: boolean; onElegir?: (archivos: File[]) => void; onQuitar?: () => void;
}) {
  const marco = `w-full overflow-hidden rounded-xl border ${ancho ? "aspect-video" : "aspect-[4/3]"}`;
  if (imagen) {
    return (
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imagen.url} alt={titulo} className={`${marco} border-champagne object-cover`} />
        <button type="button" onClick={onQuitar} aria-label={`Quitar ${titulo.toLowerCase()}`} className="mt-1 min-h-8 text-sm text-champagne hover:underline">Quitar</button>
      </div>
    );
  }
  return (
    <label className={`${marco} flex cursor-pointer items-center justify-center border-dashed border-grafito p-3 text-center text-sm text-niebla transition hover:border-champagne/50 has-focus-visible:ring-2 has-focus-visible:ring-champagne`}>
      {titulo}
      <input type="file" accept="image/png,image/jpeg,image/webp" multiple={varias} className="sr-only" aria-label={titulo}
        onChange={(e) => { const a = [...(e.target.files ?? [])]; e.target.value = ""; if (a.length) onElegir?.(a); }} />
    </label>
  );
}
