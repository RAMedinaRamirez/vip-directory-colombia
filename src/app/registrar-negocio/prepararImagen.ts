import { MAX_FOTO } from "@/data/negocios";

/** Reduce una imagen en el navegador. Al volver a dibujarla también se pierden la ubicación y demás datos de la cámara. */
async function dibujar(f: Blob, lado: number): Promise<(tipo: string, calidad: number) => Promise<Blob>> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("No pudimos leer esta imagen. Guárdala como PNG o JPG e intenta de nuevo."); });
    const e = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * e));
    c.height = Math.max(1, Math.round(img.naturalHeight * e));
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return (tipo, calidad) => new Promise<Blob>((ok, falla) => c.toBlob((b) => (b ? ok(b) : falla(new Error("No pudimos preparar la imagen."))), tipo, calidad));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** PNG, para conservar la transparencia. A 512 px siempre pesa menos que el límite en JPG. */
export async function prepararLogo(f: Blob): Promise<Blob> {
  const crear = await dibujar(f, 512);
  const png = await crear("image/png", 1);
  return png.size <= 600 * 1024 ? png : await crear("image/jpeg", 0.9);
}

export async function prepararFoto(f: Blob): Promise<Blob> {
  const crear = await dibujar(f, 1600);
  for (const calidad of [0.82, 0.65, 0.45]) {
    const jpg = await crear("image/jpeg", calidad);
    if (jpg.size <= MAX_FOTO) return jpg;
  }
  throw new Error("Esta foto pesa demasiado. Prueba con otra.");
}
