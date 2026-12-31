"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";
import { useFormStatus } from "react-dom";

function Boton({ children, className, disabled }: { children: React.ReactNode; className: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={disabled || pending}>{pending ? "Guardando…" : children}</button>;
}

/** Un error lanzado por el servidor trae `digest`; sin él, la respuesta nunca llegó (corte de red o del servidor). */
const sinRespuesta = (e: unknown) => !(e instanceof Error && "digest" in e);

/**
 * Formulario para acciones del servidor que se pueden repetir sin duplicar nada. Si la respuesta no llega,
 * lo intenta una vez más y, si vuelve a fallar, avisa sin perder la página.
 */
export default function FormAccion({ accion, children, boton, claseBoton, className, deshabilitado }: {
  accion: (form: FormData) => Promise<void>;
  children: React.ReactNode;
  boton: string;
  claseBoton: string;
  className?: string;
  deshabilitado?: boolean;
}) {
  const [fallo, setFallo] = useState(false);

  async function enviar(form: FormData) {
    setFallo(false);
    for (let intento = 1; intento <= 2; intento++) {
      try {
        return await accion(form);
      } catch (e) {
        unstable_rethrow(e);
        if (!sinRespuesta(e)) throw e;
        console.warn(`La acción no recibió respuesta (intento ${intento})`, e);
        if (intento === 1) await new Promise((r) => setTimeout(r, 1500));
      }
    }
    setFallo(true);
  }

  return (
    <form action={enviar} className={className}>
      {children}
      {fallo && (
        <p role="alert" className="mt-3 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          El servidor no respondió. Recarga la página para ver si el cambio quedó guardado; si no, vuelve a intentarlo.
        </p>
      )}
      <Boton className={claseBoton} disabled={deshabilitado}>{boton}</Boton>
    </form>
  );
}
