/**
 * Cómo se guardan fotos y videos. Junto a `<base>` (lo que se subió, tal cual) puede haber:
 * - `<base>-web.jpg|mp4` y `<base>-web.min.jpg`: la versión optimizada, sin marca. Es la que se publica;
 *   la marca de agua se dibuja encima al mostrarla (MarcaEncima).
 * - `<base>-vip.jpg|mp4` y `<base>-vip.min.jpg`: la versión anterior, con la marca grabada en la imagen.
 *   Se conserva y se muestra tal cual, sin otra marca encima.
 */
const LISTA = /-web\.(jpg|mp4)$/;
const MARCADA = /-vip\.(jpg|mp4)$/;
const PREPARADA = /-(web|vip)\.(jpg|mp4)$/;
const extension = (mime: string) => (mime === "video/mp4" ? "mp4" : "jpg");

/** La marca está grabada en la imagen: no se le pone otra encima. */
export const tieneMarca = (ruta: string) => MARCADA.test(ruta);
/** Ya es la versión optimizada sin marca. */
export const estaLista = (ruta: string) => LISTA.test(ruta);
export const tieneMini = (ruta: string) => PREPARADA.test(ruta);
export const rutaMini = (ruta: string) => ruta.replace(PREPARADA, "-$1.min.jpg");
export const rutaBase = (ruta: string) => ruta.replace(PREPARADA, "");
export const rutaLista = (base: string, mime: string) => `${base}-web.${extension(mime)}`;
export const rutaMarcada = (base: string, mime: string) => `${base}-vip.${extension(mime)}`;
/** Todo lo que hay que borrar junto con un archivo: lo que se subió y todas sus versiones. */
export const rutasRelacionadas = (ruta: string) => {
  const base = rutaBase(ruta);
  return [base, ...["web", "vip"].flatMap((v) => [`${base}-${v}.jpg`, `${base}-${v}.mp4`, `${base}-${v}.min.jpg`])];
};
