/** Marca de agua por encima, para archivos que aún no la tienen grabada. Misma posición que en prepararMedio. */
export default function MarcaEncima() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/marca/marca-agua.png" alt="" aria-hidden="true" className="pointer-events-none absolute top-[60%] left-1/2 w-1/2 max-w-72 -translate-x-1/2 -translate-y-1/2 opacity-65" />
  );
}
