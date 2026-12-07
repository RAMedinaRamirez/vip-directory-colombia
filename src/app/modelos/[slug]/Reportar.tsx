"use client";

import { useState } from "react";

const motivos = [
  "Posible persona menor de edad",
  "Suplantación de identidad",
  "Fotos o videos publicados sin consentimiento",
  "Contenido que incumple las políticas",
  "Datos personales expuestos",
  "Soy la persona del perfil y quiero eliminarlo",
  "Otro motivo",
];

export default function Reportar({ nombre }: { nombre: string }) {
  const [abierto, setAbierto] = useState(false);
  const [enviado, setEnviado] = useState<string | null>(null);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // En producción: POST /api/reportes → cola de moderación (BullMQ), prioridad alta para menores y no consentido.
    setEnviado(`R-${Date.now().toString().slice(-6)}`);
  }

  return (
    <div className="mt-6 border-t border-grafito pt-5">
      <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className="font-label text-sm tracking-wider text-niebla underline-offset-4 hover:text-champagne hover:underline">
        Reportar perfil · denunciar contenido · solicitar eliminación
      </button>
      {abierto && (
        <div className="mt-4 rounded-xl border border-grafito bg-carbon p-5">
          {enviado ? (
            <p className="leading-relaxed text-niebla">
              Recibimos tu reporte <strong className="text-champagne">{enviado}</strong>. El equipo de moderación lo revisará. Los reportes de
              posibles menores o contenido sin consentimiento ocultan el perfil mientras se revisan. <em>(Simulado en el prototipo.)</em>
            </p>
          ) : (
            <form onSubmit={enviar} className="space-y-4">
              <p className="text-sm text-niebla">Reporte sobre el perfil de <strong className="text-marfil">{nombre}</strong>.</p>
              <div>
                <label htmlFor="motivo" className="etiqueta">Motivo</label>
                <select id="motivo" required className="campo" defaultValue="">
                  <option value="" disabled>Elige un motivo</option>
                  {motivos.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="detalle" className="etiqueta">Detalles (opcional)</label>
                <textarea id="detalle" rows={3} className="campo" />
              </div>
              <div>
                <label htmlFor="correo-rep" className="etiqueta">Correo para seguimiento (opcional)</label>
                <input id="correo-rep" type="email" className="campo" />
              </div>
              <button type="submit" className="boton w-full">Enviar reporte</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
