"use client";

/** Fallo inesperado en el panel: conserva la cabecera del sitio y explica qué hacer. */
export default function ErrorAdmin() {
  return (
    <section role="alert" className="mx-auto max-w-lg py-20 text-center">
      <h1 className="font-display text-3xl">No pudimos completar la acción</h1>
      <p className="mt-3 text-sm text-niebla">Recarga la página para ver si el cambio quedó guardado antes de repetirlo.</p>
      <button type="button" onClick={() => window.location.reload()} className="boton mt-6">Recargar</button>
    </section>
  );
}
