"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, prepararYSubir, type Destino } from "@/app/registro/subida";

type Pendiente = { id: string; tipo: "foto" | "video" };

/** Pone la marca de agua (y aligera) lo que se subió antes de que existiera, o desde un celular que no pudo convertir el video. */
export default function PonerMarca({ pendientes }: { pendientes: Pendiente[] }) {
  const router = useRouter();
  const [avance, setAvance] = useState<string | null>(null);
  const [error, setError] = useState("");
  if (!pendientes.length) return null;

  async function aplicar() {
    setError("");
    let fallos = 0;
    let motivo = "";
    for (const [i, p] of pendientes.entries()) {
      const etiqueta = `${i + 1} de ${pendientes.length}`;
      setAvance(etiqueta);
      try {
        const r = await fetch(`/api/admin/archivo/${p.id}`);
        if (!r.ok) throw new Error("No se pudo leer el archivo original.");
        const original = new File([await r.blob()], p.tipo, { type: r.headers.get("content-type") ?? "" });
        let tamano = 0;
        await prepararYSubir(original, p.tipo, (d) => {
          if (!d.marca) throw new Error("Este navegador no puede convertir el video. Abre esta página en Chrome desde un computador.");
          tamano = d.tamano;
          return api<Destino>("/api/admin/marca", { accion: "preparar", archivoId: p.id });
        }, (n) => setAvance(`${etiqueta} · ${n} %`));
        await api("/api/admin/marca", { accion: "confirmar", archivoId: p.id, tamano });
      } catch (e) {
        fallos++;
        motivo = e instanceof Error ? e.message : "";
      }
    }
    setAvance(null);
    if (fallos) setError(`${fallos === 1 ? "Un archivo quedó" : `${fallos} archivos quedaron`} sin marca. ${motivo}`);
    router.refresh();
  }

  return (
    <div className="mt-3 rounded-xl border border-champagne/40 bg-champagne/5 p-4 text-sm">
      <p>
        {pendientes.length === 1 ? "Hay 1 archivo" : `Hay ${pendientes.length} archivos`} sin la marca de agua grabada. Al ponerla también cargan más rápido. El original se guarda en privado.
      </p>
      <button type="button" className="boton mt-3" disabled={avance !== null} onClick={() => void aplicar()}>
        {avance ? `Trabajando… ${avance}` : "Poner marca de agua"}
      </button>
      {avance && <p className="mt-2 text-niebla">No cierres esta página hasta que termine.</p>}
      {error && <p role="alert" className="mt-3 text-red-200">{error}</p>}
    </div>
  );
}
