import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import FiltroLugar from "@/components/FiltroLugar";
import TarjetaTienda from "@/components/TarjetaTienda";
import { RUTA_REGISTRO_TIENDA, RUTA_TIENDAS, type TiendaPublica } from "@/data/tiendas";
import { tiendasPublicas } from "@/lib/servidor/tiendas";

export const metadata = {
  title: "Sex shops en Colombia",
  description: "Sex shops con local físico y tiendas virtuales en Colombia. Solo para mayores de 18 años.",
  alternates: { canonical: "/sex-shops" },
};

async function Lista({ searchParams }: { searchParams: Promise<{ departamento?: string; ciudad?: string }> }) {
  await connection();
  const { departamento, ciudad } = await searchParams;
  let todas: TiendaPublica[] = [];
  try {
    todas = await tiendasPublicas();
  } catch (e) {
    console.error("Tiendas", e);
  }
  // Una tienda que envía a todo el país también sirve a quien busca en otra ciudad.
  const lista = todas.filter((t) => t.envios === "nacional" || ((!departamento || t.departamento === departamento) && (!ciudad || t.ciudad === ciudad)));
  const lugar = ciudad || departamento;
  return (
    <>
      <FiltroLugar ruta={RUTA_TIENDAS} departamento={departamento} ciudad={ciudad} />
      {lugar && (
        <p className="mt-6 text-sm text-niebla">
          Tiendas en {lugar} o que envían a todo el país. <Link href="/sex-shops" className="text-champagne hover:underline">Ver todas</Link>
        </p>
      )}
      {lista.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-grafito p-10 text-center text-niebla">Todavía no hay tiendas publicadas{lugar ? " para este lugar" : ""}.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((t) => <li key={t.slug}><TarjetaTienda tienda={t} href={`${RUTA_TIENDAS}/${t.slug}`} /></li>)}
        </ul>
      )}
    </>
  );
}

export default function PaginaTiendas({ searchParams }: { searchParams: Promise<{ departamento?: string; ciudad?: string }> }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl sm:text-5xl">Sex shops</h1>
        <Link href={RUTA_REGISTRO_TIENDA} className="boton-linea">Registrar mi tienda</Link>
      </div>
      <Suspense fallback={<p className="mt-8 text-niebla">Cargando tiendas…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
