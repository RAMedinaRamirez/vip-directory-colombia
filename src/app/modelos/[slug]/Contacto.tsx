"use client";

import { useState } from "react";
import type { Perfil } from "@/data/perfiles";

/** Medios de contacto autorizados por la modelo. Números ficticios en el prototipo. */
export default function Contacto({ perfil }: { perfil: Perfil }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="mt-8">
      <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Contacto autorizado</h2>
      {visible ? (
        <ul className="mt-3 space-y-2">
          {perfil.contacto.whatsapp && <li className="rounded-lg bg-carbon px-4 py-3">WhatsApp: <span className="text-champagne-claro">+57 300 000 0000</span> <span className="text-xs text-niebla">(ejemplo)</span></li>}
          {perfil.contacto.telefono && <li className="rounded-lg bg-carbon px-4 py-3">Teléfono: <span className="text-champagne-claro">+57 300 000 0000</span> <span className="text-xs text-niebla">(ejemplo)</span></li>}
          {perfil.contacto.correo && <li className="rounded-lg bg-carbon px-4 py-3">Correo: <span className="text-champagne-claro">contacto@ejemplo.co</span></li>}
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
