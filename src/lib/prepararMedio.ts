"use client";

/**
 * Prepara fotos y videos en el navegador antes de subirlos: los reduce, les graba
 * la marca de agua y crea una miniatura. Así suben rápido y pesan poco para quien los ve.
 */

export interface MedioListo {
  archivo: Blob;
  mime: "image/jpeg" | "video/mp4";
  mini: Blob;
  /** Foto optimizada sin marca de agua, para guardarla en privado. */
  limpia?: Blob;
}

const LADO_FOTO = 1600;
const LADO_MINI = 800;
const LADO_VIDEO = 1280;

let marca: Promise<HTMLImageElement> | null = null;
function cargarMarca() {
  marca ??= new Promise<HTMLImageElement>((ok, falla) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { marca = null; falla(new Error("No se pudo cargar la marca de agua. Revisa tu conexión e intenta de nuevo.")); };
    img.src = "/marca/marca-agua.png";
  });
  return marca;
}

type Contexto = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Logo translúcido, centrado y un poco abajo del medio para no tapar el rostro. */
function dibujarMarca(ctx: Contexto, logo: HTMLImageElement, w: number, h: number) {
  const ancho = Math.min(w * 0.5, h * 0.42);
  const alto = (ancho * logo.naturalHeight) / logo.naturalWidth;
  ctx.globalAlpha = 0.65;
  ctx.drawImage(logo, (w - ancho) / 2, h * 0.6 - alto / 2, ancho, alto);
  ctx.globalAlpha = 1;
}

function medidas(w: number, h: number, lado: number) {
  const e = Math.min(1, lado / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * e)), h: Math.max(1, Math.round(h * e)) };
}

function aJpeg(fuente: CanvasImageSource, w0: number, h0: number, lado: number, calidad: number, logo: HTMLImageElement | null) {
  const { w, h } = medidas(w0, h0, lado);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0b0b0c";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(fuente, 0, 0, w, h);
  if (logo) dibujarMarca(ctx, logo, w, h);
  return new Promise<Blob>((ok, falla) => c.toBlob((b) => (b ? ok(b) : falla(new Error("No se pudo preparar la imagen."))), "image/jpeg", calidad));
}

export async function prepararFoto(f: Blob): Promise<MedioListo> {
  const logo = await cargarMarca();
  const url = URL.createObjectURL(f);
  try {
    // <img> respeta la orientación con la que se tomó la foto en todos los navegadores.
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("No pudimos leer esta foto. Guárdala como JPG e intenta de nuevo."); });
    const [archivo, mini, limpia] = await Promise.all([
      aJpeg(img, img.naturalWidth, img.naturalHeight, LADO_FOTO, 0.82, logo),
      aJpeg(img, img.naturalWidth, img.naturalHeight, LADO_MINI, 0.74, logo),
      aJpeg(img, img.naturalWidth, img.naturalHeight, LADO_FOTO, 0.82, null),
    ]);
    return { archivo, mini, limpia, mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Devuelve null si este navegador no puede convertir el video (se sube el original y la marca se pone encima al mostrarlo). */
export async function prepararVideo(f: Blob, alAvanzar: (p: number) => void): Promise<MedioListo | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoDecoder === "undefined") return null;
  const logo = await cargarMarca();
  try {
    const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } = await import("mediabunny");
    const input = new Input({ source: new BlobSource(f), formats: ALL_FORMATS });
    const pista = await input.getPrimaryVideoTrack();
    if (!pista) return null;
    const m = medidas(await pista.getDisplayWidth(), await pista.getDisplayHeight(), LADO_VIDEO);
    // H.264 exige medidas pares.
    const w = Math.max(2, m.w - (m.w % 2));
    const h = Math.max(2, m.h - (m.h % 2));
    const lienzo = document.createElement("canvas");
    lienzo.width = w;
    lienzo.height = h;
    const ctx = lienzo.getContext("2d", { alpha: false })!;
    const duracion = await input.computeDuration();
    const momentoMini = Math.min(1, duracion / 3);
    let mini: Promise<Blob> | null = null;

    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const conversion = await Conversion.init({
      input,
      output,
      video: {
        codec: "avc",
        width: w,
        height: h,
        fit: "fill",
        bitrate: 2_200_000,
        keyFrameInterval: 2,
        forceTranscode: true,
        allowTransformationMetadata: false,
        processedWidth: w,
        processedHeight: h,
        process: (cuadro) => {
          cuadro.draw(ctx, 0, 0, w, h);
          dibujarMarca(ctx, logo, w, h);
          if (!mini && cuadro.timestamp >= momentoMini) mini = aJpeg(lienzo, w, h, LADO_MINI, 0.74, null);
          return lienzo;
        },
      },
    });
    // Si no se puede conservar el video o el sonido, se prefiere el original.
    if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type === "video" || d.track.type === "audio")) return null;
    conversion.onProgress = (p) => alAvanzar(p);
    await conversion.execute();
    if (!target.buffer) return null;
    mini ??= aJpeg(lienzo, w, h, LADO_MINI, 0.74, null);
    return { archivo: new Blob([target.buffer], { type: "video/mp4" }), mini: await mini, mime: "video/mp4" };
  } catch (e) {
    console.warn("No se pudo convertir el video en este navegador", e);
    return null;
  }
}
