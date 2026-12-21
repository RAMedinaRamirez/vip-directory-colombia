import Link from "next/link";
import { Suspense } from "react";
import { breB } from "@/data/pagos";
import { db } from "@/lib/servidor/almacen";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { formatoCOP } from "@/lib/slug";
import { confirmarRecargaAdmin, rechazarRecargaAdmin } from "../../acciones";

const fecha = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });
const etiqueta = { pendiente: "Pendiente", confirmada: "Confirmada", rechazada: "Rechazada" } as const;

async function Lista() {
  await exigirAdmin();
  const recargas = await db().buscar("recargas", {}, { campo: "creado", desc: true });
  const registros = await db().buscar("registros");
  if (!recargas.length) return <p className="mt-10 text-niebla">Todavía no hay recargas.</p>;
  const pendientes = recargas.filter((r) => r.estado === "pendiente");
  const resto = recargas.filter((r) => r.estado !== "pendiente").slice(0, 50);

  return (
    <>
      <h2 className="mt-8 font-display text-2xl">Por confirmar ({pendientes.length})</h2>
      {!pendientes.length && <p className="mt-3 text-niebla">No hay recargas pendientes.</p>}
      <ul className="mt-4 space-y-4">
        {pendientes.map((rc) => {
          const reg = registros.find((x) => x.id === rc.registro_id);
          return (
            <li key={rc.id} className="rounded-2xl border border-champagne/50 bg-carbon p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-3xl text-champagne">{formatoCOP(rc.monto)}</p>
                  <p className="mt-1 text-sm">
                    {reg ? <Link className="text-champagne-claro hover:underline" href={`/admin/registros/${reg.id}`}>{reg.perfil.artistico}</Link> : "Perfil eliminado"}
                    {" · "}desde {rc.banco}
                  </p>
                  <p className="mt-1 text-sm text-niebla">Referencia en el mensaje: <strong className="text-marfil">{rc.referencia}</strong> · {fecha(rc.creado)}</p>
                </div>
                <a href={`/api/admin/recarga/${rc.id}`} target="_blank" rel="noopener" className="boton-linea">Ver comprobante</a>
              </div>
              <p className="mt-4 rounded-lg bg-onix px-4 py-3 text-sm text-niebla">
                Antes de confirmar, abre la app de tu banco y revisa que llegaron <strong className="text-marfil">{formatoCOP(rc.monto)}</strong> a la llave {breB.llave}
                {" "}con la referencia <strong className="text-marfil">{rc.referencia}</strong> en el mensaje.
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <form action={confirmarRecargaAdmin}>
                  <input type="hidden" name="id" value={rc.id} />
                  <button type="submit" className="boton w-full sm:w-auto">Sí llegó: sumar {formatoCOP(rc.monto)}</button>
                </form>
                <form action={rechazarRecargaAdmin} className="flex flex-1 flex-col gap-2 sm:flex-row">
                  <input type="hidden" name="id" value={rc.id} />
                  <input name="motivo" className="campo sm:flex-1" placeholder="Motivo (opcional): no llegó, valor distinto…" maxLength={300} />
                  <button type="submit" className="boton-linea">No llegó: rechazar</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>

      {resto.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-2xl">Historial</h2>
          <ul className="mt-4 divide-y divide-grafito rounded-2xl border border-grafito">
            {resto.map((rc) => {
              const reg = registros.find((x) => x.id === rc.registro_id);
              return (
                <li key={rc.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-label text-champagne">{formatoCOP(rc.monto)}</span>
                  <span>{reg?.perfil.artistico ?? "Perfil eliminado"}</span>
                  <span className="text-niebla">{rc.referencia} · {fecha(rc.creado)}</span>
                  <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs ${rc.estado === "confirmada" ? "bg-emerald-500/15 text-emerald-300" : "bg-red-400/15 text-red-200"}`}>{etiqueta[rc.estado]}</span>
                  {rc.motivo && <span className="w-full text-xs text-niebla">{rc.motivo}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

export default function PaginaRecargas() {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Recargas de saldo</h1>
      <p className="mt-2 max-w-2xl text-sm text-niebla">
        Las modelos transfieren por Bre-B y suben el comprobante. Cuando confirmas que el dinero llegó, el valor se suma a su saldo y le avisamos por correo.
      </p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}
