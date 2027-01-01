import Link from "next/link";
import { Suspense } from "react";
import { RUTA_CLUBES, textoTipo } from "@/data/clubes";
import { db, type EstadoClub } from "@/lib/servidor/almacen";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { cambiarEstadoClub, eliminarClub } from "./acciones";
import FormularioClub from "./FormularioClub";

const estados: Array<[EstadoClub, string]> = [["publicado", "Publicados"], ["oculto", "Ocultos"]];

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const estado = estados.find(([e]) => e === sp.estado)?.[0] ?? "publicado";
  const todos = await db().buscar("clubes", {}, { campo: "creado", desc: true }).catch((e) => { console.error("Clubes", e); return null; });
  if (!todos) return <p className="mt-8 text-niebla">No pudimos leer los lugares. Si es la primera vez, falta crear la tabla «clubes» en Supabase.</p>;
  const lista = todos.filter((c) => c.estado === estado);
  return (
    <>
      <details key={todos.length} className="mt-6 rounded-2xl border border-champagne/40 p-5" open={todos.length === 0}>
        <summary className="cursor-pointer font-label text-champagne">Agregar un lugar</summary>
        <div className="mt-5"><FormularioClub /></div>
      </details>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Estados">
        {estados.map(([e, t]) => (
          <Link key={e} href={`/admin/clubes?estado=${e}`} aria-current={e === estado ? "page" : undefined}
            className={`rounded-full px-4 py-2 font-label text-sm ${e === estado ? "bg-champagne text-onix" : "border border-grafito text-niebla hover:text-marfil"}`}>
            {t} · {todos.filter((x) => x.estado === e).length}
          </Link>
        ))}
      </nav>
      {sp.error === "eliminar" && <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">Escribe ELIMINAR para confirmar el borrado definitivo.</p>}
      {lista.length === 0 && <p className="mt-10 text-niebla">No hay lugares en este estado.</p>}
      <ul className="mt-6 space-y-4">
        {lista.map((c) => (
          <li key={c.id} className="rounded-2xl border border-grafito p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-2xl break-words">{c.datos.nombre}</h2>
                <p className="mt-1 text-sm text-niebla">{textoTipo(c.datos.tipo)} · {c.datos.ciudad}, {c.datos.departamento} · {c.datos.direccion}</p>
                <p className="mt-1 text-sm text-niebla">Lo agregó {c.creado_por}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {c.estado === "publicado" && <Link href={`${RUTA_CLUBES}/${c.slug}`} className="boton-linea">Ver página</Link>}
                <form action={cambiarEstadoClub}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="estado" value={c.estado === "publicado" ? "oculto" : "publicado"} />
                  <button type="submit" className="boton-linea">{c.estado === "publicado" ? "Ocultar" : "Volver a publicar"}</button>
                </form>
              </div>
            </div>
            {/* La clave cambia al guardar: cierra el formulario y lo deja con los datos nuevos. */}
            <details key={JSON.stringify(c.datos)} className="mt-4 text-sm">
              <summary className="cursor-pointer text-champagne">Editar</summary>
              <div className="mt-4"><FormularioClub id={c.id} datos={c.datos} /></div>
            </details>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-red-200">Eliminar definitivamente</summary>
              <form action={eliminarClub} className="mt-3 flex flex-wrap gap-3">
                <input type="hidden" name="id" value={c.id} />
                <input name="confirmar" aria-label="Escribe ELIMINAR" placeholder="Escribe ELIMINAR" className="campo min-w-40 flex-1" />
                <button type="submit" className="boton-linea">Eliminar</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PaginaClubesAdmin({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Clubes y reservados</h1>
      <p className="mt-2 text-sm text-niebla">Solo los administradores agregan lugares. Se publican de inmediato en <Link href={RUTA_CLUBES} className="text-champagne hover:underline">{RUTA_CLUBES}</Link>.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
