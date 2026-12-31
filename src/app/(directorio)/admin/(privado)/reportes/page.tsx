import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/servidor/almacen";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { atenderReporte } from "../../acciones";

async function Lista() {
  await exigirAdmin();
  const reportes = await db().buscar("reportes", {}, { campo: "creado", desc: true });
  const registros = await db().buscar("registros");
  if (!reportes.length) return <p className="mt-10 text-niebla">No hay reportes.</p>;
  return (
    <ul className="mt-6 space-y-3">
      {reportes.map((r) => {
        const reg = registros.find((x) => x.slug === r.slug);
        return (
          <li key={r.id} className={`rounded-2xl border p-5 ${r.atendido ? "border-grafito opacity-60" : "border-champagne/40"}`}>
            <div className="flex flex-wrap justify-between gap-3">
              <p className="font-label text-sm text-champagne">{r.motivo}</p>
              <p className="text-xs text-niebla">{new Date(r.creado).toLocaleString("es-CO", { timeZone: "America/Bogota" })}</p>
            </div>
            <p className="mt-2 text-sm">
              Perfil: {reg ? <Link className="text-champagne hover:underline" href={`/admin/registros/${reg.id}`}>{reg.perfil.artistico} ({reg.estado})</Link> : r.slug}
            </p>
            {r.detalle && <p className="mt-2 text-sm whitespace-pre-wrap text-niebla">{r.detalle}</p>}
            {r.contacto && <p className="mt-1 text-xs text-niebla">Contacto: {r.contacto}</p>}
            {!r.atendido && (
              <form action={atenderReporte} className="mt-3">
                <input type="hidden" name="id" value={r.id} />
                <button className="boton-linea" type="submit">Marcar como atendido</button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function PaginaReportes() {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Reportes</h1>
      <p className="mt-2 text-sm text-niebla">Los reportes por posible menor, suplantación o contenido sin consentimiento ocultan el perfil hasta que lo revises.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}
