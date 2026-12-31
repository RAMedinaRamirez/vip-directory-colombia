/**
 * Archivos listos para la web: comprimidos y con la marca de agua grabada en la imagen.
 * Se reconocen por la ruta: `<base>-vip.jpg` o `<base>-vip.mp4`, con su miniatura en `<base>-vip.min.jpg`.
 * `<base>` guarda en privado la foto sin marca: la copia optimizada, o el original si la marca se puso después
 * (desde el administrador). Nunca se entrega al público; sirve para volver a poner la marca si cambia el logo.
 */
const MARCADA = /-vip\.(jpg|mp4)$/;

export const tieneMarca = (ruta: string) => MARCADA.test(ruta);
export const rutaMarcada = (base: string, mime: string) => `${base}-vip.${mime === "video/mp4" ? "mp4" : "jpg"}`;
export const rutaMini = (ruta: string) => ruta.replace(MARCADA, "-vip.min.jpg");
/** Dónde se guarda, en privado, la versión sin marca de un archivo marcado. */
export const rutaLimpia = (ruta: string) => ruta.replace(MARCADA, "");
/** Todo lo que hay que borrar junto con un archivo: él mismo, su miniatura, la versión sin marca y copias marcadas a medio subir. */
export const rutasRelacionadas = (ruta: string) => (tieneMarca(ruta) ? [ruta, rutaMini(ruta), rutaLimpia(ruta)] : [ruta, `${ruta}-vip.jpg`, `${ruta}-vip.mp4`, `${ruta}-vip.min.jpg`]);
