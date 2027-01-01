/**
 * Marca de agua por encima de fotos y videos que no la traen grabada. Cubre a su contenedor (que debe ser
 * `relative`) y se mide con él, para verse igual en una miniatura y en la foto ampliada.
 */
export default function MarcaEncima() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/marca-agua.png" alt="" draggable={false} className="absolute top-[60%] left-1/2 h-auto w-[min(50cqw,42cqh)] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-65" />
    </span>
  );
}
