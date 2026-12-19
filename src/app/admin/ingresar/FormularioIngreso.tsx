"use client";

import { useActionState } from "react";
import { ingresar } from "../acciones";

export default function FormularioIngreso() {
  const [error, accion, pendiente] = useActionState(ingresar, null);
  return (
    <form action={accion} className="mt-8 space-y-4">
      <div>
        <label htmlFor="usuario" className="etiqueta">Usuario</label>
        <input id="usuario" name="usuario" required autoComplete="username" autoCapitalize="none" spellCheck={false} className="campo" />
      </div>
      <div>
        <label htmlFor="clave" className="etiqueta">Contraseña</label>
        <input id="clave" name="clave" type="password" required autoComplete="current-password" className="campo" />
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button type="submit" disabled={pendiente} className="boton w-full">{pendiente ? "Verificando…" : "Ingresar"}</button>
    </form>
  );
}
