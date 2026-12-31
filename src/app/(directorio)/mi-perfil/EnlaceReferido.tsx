"use client";

import { useState } from "react";

/** Enlace personal de referido con botón para copiar o compartir. */
export default function EnlaceReferido({ enlace, compacto = false }: { enlace: string; compacto?: boolean }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ title: "VIP Directory Colombia", text: "Publica tu perfil gratis en VIP Directory Colombia", url: enlace });
        return;
      }
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  }

  return (
    <div className={`mt-3 flex gap-2 ${compacto ? "" : "flex-col sm:flex-row"}`}>
      <input readOnly value={enlace} className={`campo min-w-0 flex-1 text-sm ${compacto ? "py-2" : ""}`} onFocus={(e) => e.currentTarget.select()} aria-label="Tu enlace de referido" />
      <button type="button" className={compacto ? "boton-linea min-h-9 shrink-0 px-4 text-xs" : "boton shrink-0"} onClick={copiar}>{copiado ? "Copiado" : "Copiar enlace"}</button>
    </div>
  );
}
