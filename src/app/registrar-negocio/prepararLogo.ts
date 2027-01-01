const LADO = 512;

/** Reduce el logo en el navegador y lo guarda como PNG, para conservar la transparencia. 512 px siempre pesa menos que el límite en JPG. */
export async function prepararLogo(f: Blob): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("No pudimos leer esta imagen. Guárdala como PNG o JPG e intenta de nuevo."); });
    const e = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * e));
    c.height = Math.max(1, Math.round(img.naturalHeight * e));
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const crear = (tipo: string) => new Promise<Blob>((ok, falla) => c.toBlob((b) => (b ? ok(b) : falla(new Error("No pudimos preparar el logo."))), tipo, 0.9));
    const png = await crear("image/png");
    return png.size <= 600 * 1024 ? png : await crear("image/jpeg");
  } finally {
    URL.revokeObjectURL(url);
  }
}
