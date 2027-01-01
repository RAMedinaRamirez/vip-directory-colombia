import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import FiltroLugar from "@/components/FiltroLugar";
import TarjetaClub from "@/components/TarjetaClub";
import { RUTA_CLUBES, type ClubPublico } from "@/data/clubes";
import { empresa } from "@/data/empresa";
import { clubesPublicos } from "@/lib/servidor/clubes";

export const metadata = {
  title: "Clubes y reservados en Colombia",
  description: "Clubes y reservados para mayores de 18 años en Colombia: dirección, horario y contacto.",
  alternates: { canonical: RUTA_CLUBES },
};

type Busqueda = Promise<{ tipo?: string; departamento?: string; ciudad?: string }>;
const filtros = [["", "Todos"], ["club", "Clubes"], ["reservado", "Reservados"]] as const;

async function Lista({ searchParams }: { searchParams: Busqueda }) {
  await connection();
  const sp = await searchParams;
  const departamento = sp.departamento ?? "";
  const ciudad = sp.ciudad ?? "";
  const tipo = filtros.find(([k]) => k === sp.tipo)?.[0] ?? "";
  let todos: ClubPublico[] = [];
  try {
    todos = await clubesPublicos();
  } catch (e) {
    console.error("Clubes", e);
  }
  const lista = todos.filter((c) => (!tipo || c.tipo === tipo || c.tipo === "ambos") && (!departamento || c.departamento === departamento) && (!ciudad || c.ciudad === ciudad));
  const enlace = (k: string) => {
    const q = new URLSearchParams(Object.entries({ tipo: k, departamento, ciudad }).filter(([, v]) => v));
    return q.size ? `${RUTA_CLUBES}?${q}` : RUTA_CLUBES;
  };
  return (
    <>
      <nav aria-label="Tipo de lugar" className="mt-6 flex flex-wrap gap-2">
        {filtros.map(([k, t]) => (
          <Link key={k} href={enlace(k)} scroll={false} aria-current={k === tipo ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-lg border px-4 font-label text-sm tracking-wide transition ${k === tipo ? "border-champagne bg-champagne/15 text-champagne-claro" : "border-grafito text-niebla hover:border-champagne/60 hover:text-marfil"}`}>
            {t}
          </Link>
        ))}
      </nav>
      <FiltroLugar ruta={RUTA_CLUBES} departamento={departamento} ciudad={ciudad} otros={{ tipo }} />
      {lista.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-grafito p-10 text-center text-niebla">
          {todos.length === 0 ? <p>Muy pronto publicaremos los primeros lugares.</p> : (
            <p>No hay lugares con estos filtros. <Link href={RUTA_CLUBES} className="text-champagne hover:underline">Ver todos</Link></p>
          )}
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((c) => <li key={c.slug}><TarjetaClub club={c} /></li>)}
        </ul>
      )}
    </>
  );
}

export default function PaginaClubes({ searchParams }: { searchParams: Busqueda }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-10">
      <h1 className="font-display text-4xl sm:text-5xl">Clubes y reservados</h1>
      <p className="mt-3 max-w-2xl text-niebla">Lugares para mayores de 18 años, con su dirección, horario y contacto.</p>
      <Suspense fallback={<p className="mt-8 text-niebla">Cargando lugares…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
      <p className="mt-10 text-sm text-niebla">
        ¿Tienes un club o un reservado? Escríbenos a{" "}
        <a href={`mailto:${empresa.correo}?subject=${encodeURIComponent("Publicar mi club o reservado")}`} className="text-champagne hover:underline">{empresa.correo}</a> para publicarlo.
      </p>
    </div>
  );
}
