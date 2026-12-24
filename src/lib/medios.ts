/**
 * Archivos listos para la web: comprimidos y con la marca de agua grabada en la imagen.
 * Se reconocen por la ruta: `<base>-vip.jpg` o `<base>-vip.mp4`, con su miniatura en `<base>-vip.min.jpg`.
 * Si la marca se puso después (desde el administrador), `<base>` es la ruta del original, que se conserva en privado.
 */
const MARCADA = /-vip\.(jpg|mp4)$/;

export const tieneMarca = (ruta: string) => MARCADA.test(ruta);
export const rutaMarcada = (base: string, mime: string) => `${base}-vip.${mime === "video/mp4" ? "mp4" : "jpg"}`;
export const rutaMini = (ruta: string) => ruta.replace(MARCADA, "-vip.min.jpg");
/** Todo lo que hay que borrar junto con un archivo: él mismo, su miniatura, el original y copias marcadas a medio subir. */
export const rutasRelacionadas = (ruta: string) => (tieneMarca(ruta) ? [ruta, rutaMini(ruta), ruta.replace(MARCADA, "")] : [ruta, `${ruta}-vip.jpg`, `${ruta}-vip.mp4`, `${ruta}-vip.min.jpg`]);
