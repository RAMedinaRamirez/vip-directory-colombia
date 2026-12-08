import Link from "next/link";
import { Suspense } from "react";
import { db, type EstadoRegistro } from "@/lib/servidor/almacen";
import { exigirAdmin } from "@/lib/servidor/sesion";

const estados: Array<[EstadoRegistro | "cambios", string]> = [
  ["pendiente", "Por revisar"],
  ["cambios", "Cambios por revisar"],
  ["aprobado", "Publicados"],
  ["rechazado", "Rechazados"],
  ["retirado", "Retirados"],
  ["borrador", "Incompletos"],
];

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdmin();
  const estado = ((await searchParams).estado as EstadoRegistro | "cambios") || "pendiente";
  const coincide = (r: { estado: EstadoRegistro; perfil_pendiente?: unknown }, e: EstadoRegistro | "cambios") => (e === "cambios" ? !!r.perfil_pendiente : r.estado === e);
  const todos = await db().buscar("registros", {}, { campo: "creado", desc: true });
  const lista = todos.filter((r) => coincide(r, estado));
  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Estados">
        {estados.map(([e, t]) => {
          const n = todos.filter((r) => coincide(r, e)).length;
          return (
            <Link key={e} href={`/admin?estado=${e}`} aria-current={e === estado ? "page" : undefined}
              className={`rounded-full px-4 py-2 font-label text-sm ${e === estado ? "bg-champagne text-onix" : "border border-grafito text-niebla hover:text-marfil"}`}>
              {t} · {n}
            </Link>
          );
        })}
      </nav>
      {lista.length === 0 ? (
        <p className="mt-10 text-niebla">No hay registros en este estado.</p>
      ) : (
        <ul className="mt-6 divide-y divide-grafito rounded-2xl border border-grafito">
          {lista.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/registros/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-carbon">
                <span>
                  <span className="font-display text-xl">{r.perfil.artistico}</span>
                  <span className="ml-3 text-sm text-niebla">{r.perfil.ciudad}, {r.perfil.departamento}</span>
                  {r.motivo && <span className="ml-3 text-xs text-red-300">{r.motivo}</span>}
                </span>
                <span className="text-sm text-niebla tabular-nums">{new Date(r.creado).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function PaginaRegistros({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Registros</h1>
      <p className="mt-2 text-sm text-niebla">Ningún perfil se publica sin tu aprobación. Revisa documento, rostro y fecha de nacimiento antes de aprobar.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
