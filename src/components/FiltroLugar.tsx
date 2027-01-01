"use client";

import { useRouter } from "next/navigation";
import SelectorUbicacion from "./SelectorUbicacion";

/** Filtra una página de negocios por departamento y ciudad. El lugar queda en la dirección, para poder compartirla. */
export default function FiltroLugar({ ruta, departamento = "", ciudad = "", otros }: { ruta: string; departamento?: string; ciudad?: string; otros?: Record<string, string> }) {
  const router = useRouter();
  return (
    <div className="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2">
      <SelectorUbicacion
        departamento={departamento}
        ciudad={ciudad}
        idPrefijo="lugar"
        onCambio={(d, c) => {
          const q = new URLSearchParams(Object.entries({ ...otros, departamento: d, ciudad: c }).filter(([, v]) => v));
          router.push(q.size ? `${ruta}?${q}` : ruta, { scroll: false });
        }}
      />
    </div>
  );
}
