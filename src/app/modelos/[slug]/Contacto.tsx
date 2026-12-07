"use client";

import { useState } from "react";
import type { Perfil } from "@/data/perfiles";

/** Medios de contacto autorizados por la anunciante. */
export default function Contacto({ perfil }: { perfil: Perfil }) {
  const [visible, setVisible] = useState(false);
  const d = perfil.datosContacto;
  const ejemplo = !d;
  const wa = d?.whatsapp?.replace(/[^\d]/g, "");
  return (
    <div className="mt-8">
      <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Contacto autorizado</h2>
      {visible ? (
        <ul className="mt-3 space-y-2">
          {perfil.contacto.whatsapp && (
            <li className="rounded-lg bg-carbon px-4 py-3">
              WhatsApp:{" "}
              {ejemplo ? <><span className="text-champagne-claro">+57 300 000 0000</span> <span className="text-xs text-niebla">(ejemplo)</span></> : (
                <a className="text-champagne-claro hover:underline" href={`https://wa.me/${wa && wa.length === 10 ? `57${wa}` : wa}`} target="_blank" rel="noopener nofollow">{d.whatsapp}</a>
              )}
            </li>
          )}
          {perfil.contacto.telefono && (
            <li className="rounded-lg bg-carbon px-4 py-3">
              Teléfono:{" "}
              {ejemplo ? <><span className="text-champagne-claro">+57 300 000 0000</span> <span className="text-xs text-niebla">(ejemplo)</span></> : (
                <a className="text-champagne-claro hover:underline" href={`tel:${d.telefono}`}>{d.telefono}</a>
              )}
            </li>
          )}
          {perfil.contacto.correo && (
            <li className="rounded-lg bg-carbon px-4 py-3">
              Correo:{" "}
              {ejemplo ? <span className="text-champagne-claro">contacto@ejemplo.co</span> : <a className="text-champagne-claro hover:underline" href={`mailto:${d.correo}`}>{d.correo}</a>}
            </li>
          )}
        </ul>
      ) : (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <button type="button" className="boton flex-1" onClick={() => setVisible(true)}>Mostrar contacto</button>
        </div>
      )}
      <p className="mt-2 text-xs text-niebla/80">Solo se muestran los medios que la anunciante autorizó.</p>
    </div>
  );
}
