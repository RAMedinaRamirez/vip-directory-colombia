"use client";

/**
 * Prepara fotos y videos en el navegador antes de subirlos: los reduce y
 * crea una miniatura. Así suben rápido y pesan poco para quien los ve. Se guardan sin marca de agua:
 * la marca se dibuja encima al mostrarlos.
 */

export interface MedioListo {
  archivo: Blob;
  mime: "image/jpeg" | "video/mp4";
  mini: Blob;
}

const LADO_FOTO = 1600;
const LADO_MINI = 800;
const LADO_VIDEO = 1280;

function medidas(w: number, h: number, lado: number) {
  const e = Math.min(1, lado / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * e)), h: Math.max(1, Math.round(h * e)) };
}

function aJpeg(fuente: CanvasImageSource, w0: number, h0: number, lado: number, calidad: number) {
  const { w, h } = medidas(w0, h0, lado);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0b0b0c";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(fuente, 0, 0, w, h);
  return new Promise<Blob>((ok, falla) => c.toBlob((b) => (b ? ok(b) : falla(new Error("No se pudo preparar la imagen."))), "image/jpeg", calidad));
}

export async function prepararFoto(f: Blob): Promise<MedioListo> {
  const url = URL.createObjectURL(f);
  try {
    // <img> respeta la orientación con la que se tomó la foto en todos los navegadores.
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("No pudimos leer esta foto. Guárdala como JPG e intenta de nuevo."); });
    const [archivo, mini] = await Promise.all([
      aJpeg(img, img.naturalWidth, img.naturalHeight, LADO_FOTO, 0.82),
      aJpeg(img, img.naturalWidth, img.naturalHeight, LADO_MINI, 0.74),
    ]);
    return { archivo, mini, mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Devuelve null si este navegador no puede convertir el video (se sube el original). */
export async function prepararVideo(f: Blob, alAvanzar: (p: number) => void): Promise<MedioListo | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoDecoder === "undefined") return null;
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
          if (!mini && cuadro.timestamp >= momentoMini) mini = aJpeg(lienzo, w, h, LADO_MINI, 0.74);
          return lienzo;
        },
      },
    });
    // Si no se puede conservar el video o el sonido, se prefiere el original.
    if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type === "video" || d.track.type === "audio")) return null;
    conversion.onProgress = (p) => alAvanzar(p);
    await conversion.execute();
    if (!target.buffer) return null;
    mini ??= aJpeg(lienzo, w, h, LADO_MINI, 0.74);
    return { archivo: new Blob([target.buffer], { type: "video/mp4" }), mini: await mini, mime: "video/mp4" };
  } catch (e) {
    console.warn("No se pudo convertir el video en este navegador", e);
    return null;
  }
}
