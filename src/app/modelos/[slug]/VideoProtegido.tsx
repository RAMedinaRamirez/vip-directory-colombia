"use client";

import { useEffect, useRef, useState } from "react";
import MarcaEncima from "@/components/MarcaEncima";

/**
 * Video con la marca de agua por encima. La pantalla completa del propio video taparía la marca, así que
 * se quita de sus controles y se amplía el recuadro entero, con la marca incluida (donde el navegador lo permite).
 */
export default function VideoProtegido({ url, mini, marcado }: { url: string; mini?: string; marcado: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const [completa, setCompleta] = useState(false);
  const [puede, setPuede] = useState(false);

  useEffect(() => {
    const cambio = () => setCompleta(document.fullscreenElement === caja.current);
    const t = setTimeout(() => setPuede(document.fullscreenEnabled === true), 0);
    document.addEventListener("fullscreenchange", cambio);
    return () => { clearTimeout(t); document.removeEventListener("fullscreenchange", cambio); };
  }, []);

  return (
    <div ref={caja} data-protegido="" className="relative">
      <video
        src={url}
        poster={mini}
        controls
        controlsList={`nodownload noremoteplayback${marcado ? "" : " nofullscreen"}`}
        disablePictureInPicture
        disableRemotePlayback
        preload={mini ? "none" : "metadata"}
        playsInline
        className={completa ? "h-full w-full bg-onix object-contain" : "aspect-video w-full rounded-xl bg-carbon"}
      />
      {!marcado && <MarcaEncima />}
      {!marcado && puede && (
        <button
          type="button"
          aria-label={completa ? "Salir de pantalla completa" : "Ver en pantalla completa"}
          onClick={() => void (completa ? document.exitFullscreen() : caja.current?.requestFullscreen())?.catch(() => {})}
          className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-onix/60 text-lg text-marfil hover:text-champagne"
        >
          {completa ? "✕" : "⛶"}
        </button>
      )}
    </div>
  );
}
