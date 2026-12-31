"use client";

import { useActionState } from "react";

type Estado = { error?: string; ok?: string } | null;

/** Formulario de una acción del servidor que devuelve { error } u { ok }. */
export default function FormEstado({ accion, children, boton, className = "" }: {
  accion: (prev: Estado, form: FormData) => Promise<Estado>;
  children: React.ReactNode;
  boton: string;
  className?: string;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, null);
  return (
    <form action={enviar} className={`space-y-4 ${className}`}>
      {children}
      {estado?.error && <p role="alert" className="text-sm text-red-300">{estado.error}</p>}
      {estado?.ok && <p role="status" className="text-sm text-emerald-300">{estado.ok}</p>}
      <button type="submit" disabled={pendiente} className="boton w-full sm:w-auto">{pendiente ? "Guardando…" : boton}</button>
    </form>
  );
}
