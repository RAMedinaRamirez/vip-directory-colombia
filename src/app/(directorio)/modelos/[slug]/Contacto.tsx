"use client";

import { useState } from "react";
import { enlaceContacto, mediosContacto } from "@/data/catalogo";
import type { Perfil } from "@/data/perfiles";

const ejemploDatos = { whatsapp: "+57 300 000 0000", telefono: "+57 300 000 0000", telegram: "ejemplo", correo: "contacto@ejemplo.co" };

/** Medios de contacto autorizados por la anunciante. */
export default function Contacto({ perfil }: { perfil: Perfil }) {
  const [visible, setVisible] = useState(false);
  const ejemplo = !perfil.datosContacto;
  const d = perfil.datosContacto ?? ejemploDatos;
  const lista = mediosContacto
    .filter((m) => perfil.contacto[m.clave])
    .map((m) => ({ ...m, enlace: enlaceContacto(m.clave, d) }))
    .filter((m) => m.enlace);
  if (!lista.length) return null;
  return (
    <div className="mt-8">
      <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Contacto autorizado</h2>
      {visible ? (
        <ul className="mt-3 space-y-2">
          {lista.map((m) => (
            <li key={m.clave} className="rounded-lg bg-carbon px-4 py-3">
              {m.texto}:{" "}
              {ejemplo ? (
                <><span className="text-champagne-claro">{m.enlace!.texto}</span> <span className="text-xs text-niebla">(ejemplo)</span></>
              ) : (
                <a className="text-champagne-claro hover:underline" href={m.enlace!.href} target={m.enlace!.href.startsWith("http") ? "_blank" : undefined} rel="noopener nofollow">
                  {m.enlace!.texto}
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3">
          <p className="text-sm text-niebla">{lista.map((m) => m.texto).join(" · ")}</p>
          <button type="button" className="boton mt-3 w-full sm:w-auto" onClick={() => setVisible(true)}>Mostrar contacto</button>
        </div>
      )}
      <p className="mt-2 text-xs text-niebla/80">Solo se muestran los medios que la anunciante autorizó.</p>
    </div>
  );
}
