"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, prepararYSubir, type Destino } from "@/app/(directorio)/registro/subida";

type Pendiente = { id: string; tipo: "foto" | "video" };
class SinConversion extends Error {}

/** Archivos que ya se intentaron en esta visita: no se vuelven a descargar en cada página. */
const intentados = new Set<string>();
let trabajando = false;

async function ponerMarca(p: Pendiente) {
  const r = await fetch(`/api/admin/archivo/${p.id}`);
  if (!r.ok) throw new Error("No se pudo leer el archivo original.");
  const original = new File([await r.blob()], p.tipo, { type: r.headers.get("content-type") ?? "" });
  let tamano = 0;
  await prepararYSubir(original, p.tipo, (d) => {
    if (!d.marca) throw new SinConversion();
    tamano = d.tamano;
    return api<Destino>("/api/admin/marca", { accion: "preparar", archivoId: p.id });
  }, () => {});
  await api("/api/admin/marca", { accion: "confirmar", archivoId: p.id, tamano });
}

/**
 * Graba la marca de agua, sin pulsar nada, en lo que se subió sin ella: archivos antiguos y videos que
 * un celular no pudo convertir. Trabaja mientras el panel está abierto y continúa en la siguiente visita.
 */
export default function MarcaAutomatica() {
  const ruta = usePathname();
  const router = useRouter();
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    async function revisar() {
      if (trabajando) return;
      trabajando = true;
      let listos = 0;
      let videosSinConvertir = 0;
      try {
        const { pendientes } = await api<{ pendientes: Pendiente[] }>("/api/admin/marca", { accion: "pendientes" });
        const lista = pendientes.filter((p) => !intentados.has(p.id));
        for (const [i, p] of lista.entries()) {
          setAviso(`Poniendo la marca de agua: ${i + 1} de ${lista.length}. Deja esta página abierta.`);
          intentados.add(p.id);
          try {
            await ponerMarca(p);
            listos++;
          } catch (e) {
            if (e instanceof SinConversion) videosSinConvertir++;
            else console.warn("No se pudo poner la marca de agua", p.id, e);
          }
        }
      } catch (e) {
        console.warn("No se pudo revisar la marca de agua", e);
      } finally {
        trabajando = false;
      }
      if (listos) router.refresh();
      if (videosSinConvertir) {
        setAviso(`${videosSinConvertir === 1 ? "Un video necesita" : `${videosSinConvertir} videos necesitan`} que abras este panel en Chrome desde un computador para grabarle la marca. Mientras tanto se muestra por encima.`);
      } else setAviso(listos ? "Marca de agua lista." : "");
      if (listos && !videosSinConvertir) setTimeout(() => setAviso((a) => (a === "Marca de agua lista." ? "" : a)), 5000);
    }
    // Una sola pestaña a la vez, para no hacer el trabajo dos veces.
    if (navigator.locks) void navigator.locks.request("marca-de-agua", { ifAvailable: true }, (l) => (l ? revisar() : undefined));
    else void revisar();
  }, [ruta, router]);

  if (!aviso) return null;
  return (
    <p role="status" className="fixed right-4 bottom-4 left-4 z-50 rounded-xl border border-champagne/50 bg-carbon px-4 py-3 text-sm text-marfil shadow-lg sm:left-auto sm:max-w-sm">
      {aviso}
    </p>
  );
}
