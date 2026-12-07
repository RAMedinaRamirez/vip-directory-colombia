"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SelectorUbicacion from "./SelectorUbicacion";

export default function BuscadorRapido() {
  const router = useRouter();
  const [dep, setDep] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [verificadas, setVerificadas] = useState(true);

  function buscar(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (dep) q.set("departamento", dep);
    if (ciudad) q.set("ciudad", ciudad);
    if (verificadas) q.set("verificadas", "1");
    router.push(`/buscar?${q.toString()}`);
  }

  return (
    <form onSubmit={buscar} className="grid gap-4 rounded-2xl border border-grafito bg-carbon/90 p-5 backdrop-blur sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
      <SelectorUbicacion departamento={dep} ciudad={ciudad} idPrefijo="rapido" onCambio={(d, c) => { setDep(d); setCiudad(c); }} />
      <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-1">
        <label className="flex items-center gap-2 text-sm text-niebla">
          <input type="checkbox" checked={verificadas} onChange={(e) => setVerificadas(e.target.checked)} className="h-4 w-4 accent-champagne" />
          Solo verificadas
        </label>
        <button type="submit" className="boton">Buscar perfiles</button>
      </div>
    </form>
  );
}
