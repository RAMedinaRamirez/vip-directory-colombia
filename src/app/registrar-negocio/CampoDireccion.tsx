"use client";

import { useEffect, useId, useRef, useState } from "react";

interface Sugerencia { direccion: string; zona: string }

/**
 * Dirección del local con sugerencias mientras se escribe. Las sugerencias son una ayuda:
 * si no hay (o el servicio falla), lo escrito a mano vale igual.
 */
export default function CampoDireccion({ id, valor, departamento, ciudad, onCambio }: {
  id: string; valor: string; departamento: string; ciudad: string; onCambio: (v: string) => void;
}) {
  const lista = useId();
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const [estado, setEstado] = useState<"" | "elegida" | "sin-resultados">("");
  const apagado = useRef(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pedido = useRef<AbortController>(undefined);

  function cancelar() {
    clearTimeout(espera.current);
    pedido.current?.abort();
  }
  useEffect(() => cancelar, []);

  function escribir(texto: string) {
    onCambio(texto);
    cancelar();
    setEstado("");
    setActiva(-1);
    if (apagado.current || !ciudad || texto.trim().length < 5) { setSugerencias([]); return; }
    espera.current = setTimeout(() => void buscar(texto), 400);
  }

  async function buscar(texto: string) {
    const control = new AbortController();
    pedido.current = control;
    try {
      const r = await fetch("/api/direcciones", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texto, departamento, ciudad }), signal: control.signal });
      const d = (await r.json()) as { activo?: boolean; sugerencias?: Sugerencia[] };
      if (control.signal.aborted) return;
      if (!d.activo) { apagado.current = true; return; }
      const s = d.sugerencias;
      if (!s) { setSugerencias([]); return; }
      setSugerencias(s);
      setAbierta(true);
      setEstado(s.length ? "" : "sin-resultados");
    } catch {
      // Sin conexión con el servicio: se sigue escribiendo a mano.
    }
  }

  function elegir(s: Sugerencia) {
    cancelar();
    onCambio(s.direccion);
    setSugerencias([]);
    setActiva(-1);
    setEstado("elegida");
  }

  function tecla(e: React.KeyboardEvent) {
    if (!visible) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = sugerencias.length;
      setActiva((i) => (e.key === "ArrowDown" ? (i + 1) % n : (i <= 0 ? n : i) - 1));
    } else if (e.key === "Enter" && activa >= 0) {
      e.preventDefault();
      elegir(sugerencias[activa]);
    } else if (e.key === "Escape") setAbierta(false);
  }

  const visible = abierta && sugerencias.length > 0;
  return (
    <div>
      <label htmlFor={id} className="etiqueta">Dirección del local *</label>
      <div className="relative">
        <input id={id} className="campo" maxLength={120} placeholder="Calle 00 # 00-00, local 0" autoComplete="off" value={valor}
          role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={lista} aria-activedescendant={activa >= 0 ? `${lista}-${activa}` : undefined} aria-describedby={`${id}-ayuda`}
          onChange={(e) => escribir(e.target.value)} onKeyDown={tecla} onFocus={() => setAbierta(true)} onBlur={() => setAbierta(false)} />
        {visible && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-champagne/50 bg-carbon shadow-xl shadow-black/50">
            <ul id={lista} role="listbox" aria-label="Direcciones sugeridas">
              {sugerencias.map((s, i) => (
                // onMouseDown sin efecto: el campo no pierde el foco antes de elegir.
                <li key={`${s.direccion}|${s.zona}`} id={`${lista}-${i}`} role="option" aria-selected={i === activa}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(s)} onMouseEnter={() => setActiva(i)}
                  className={`cursor-pointer px-4 py-3 ${i === activa ? "bg-champagne/15" : ""}`}>
                  <span className="block text-sm">{s.direccion}</span>
                  <span className="block text-xs text-niebla">{s.zona}</span>
                </li>
              ))}
            </ul>
            <p translate="no" className="border-t border-grafito px-4 py-2 text-right text-xs text-niebla">Google Maps</p>
          </div>
        )}
      </div>
      <p id={`${id}-ayuda`} role="status" className={`mt-1 text-xs ${estado === "elegida" ? "text-champagne" : "text-niebla"}`}>
        {estado === "elegida" ? "✓ Dirección encontrada. Agrega el número del local si hace falta."
          : estado === "sin-resultados" ? "No encontramos esta dirección. Revísala; si está bien, déjala así."
          : "Se publica para que los clientes lleguen."}
      </p>
    </div>
  );
}
