import Link from "next/link";
import { Suspense } from "react";
import { Estrellas } from "@/components/Estrellas";
import { db, type EstadoResena } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { aprobarResena, rechazarResena } from "../../acciones";

const estados: Array<[EstadoResena, string]> = [["pendiente", "Por revisar"], ["aprobada", "Publicadas"], ["rechazada", "Rechazadas"]];

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdmin();
  const pedido = (await searchParams).estado;
  const estado = estados.find(([e]) => e === pedido)?.[0] ?? "pendiente";
  const [todas, registros, clientes] = await Promise.all([
    db().buscar("resenas", {}, { campo: "creado", desc: true }), db().buscar("registros"),
    db().buscar("clientes"),
  ]);
  const lista = todas.filter((r) => r.estado === estado);
  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Estados">
        {estados.map(([e, t]) => (
          <Link key={e} href={`/admin/resenas?estado=${e}`} aria-current={e === estado ? "page" : undefined}
            className={`rounded-full px-4 py-2 font-label text-sm ${e === estado ? "bg-champagne text-onix" : "border border-grafito text-niebla hover:text-marfil"}`}>
            {t} · {todas.filter((r) => r.estado === e).length}
          </Link>
        ))}
      </nav>
      {lista.length === 0 ? (
        <p className="mt-10 text-niebla">No hay reseñas en este estado.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {lista.map((r) => {
            const cliente = clientes.find((x) => x.id === r.cliente_id);
            const reg = registros.find((x) => x.id === r.registro_id);
            return (
              <li key={r.id} className="rounded-2xl border border-grafito p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Estrellas valor={r.calificacion} />
                  <p className="text-xs text-niebla">{new Date(r.creado).toLocaleString("es-CO", { timeZone: "America/Bogota" })}</p>
                </div>
                <p className="mt-3 break-words whitespace-pre-wrap">{r.texto}</p>
                <p className="mt-3 text-sm text-niebla">
                  {r.autor} sobre {reg ? <Link className="text-champagne hover:underline" href={`/admin/registros/${reg.id}`}>{reg.perfil.artistico}</Link> : "un perfil eliminado"}
                  {reg?.acepta_resenas === false && " (tiene las reseñas desactivadas)"}
                </p>
                {cliente && <p className="mt-1 text-xs break-all text-niebla">Correo del cliente (privado, sin comprobar): {descifrarTexto(cliente.correo_cifrado)}</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  {r.estado !== "aprobada" && (
                    <form action={aprobarResena}><input type="hidden" name="id" value={r.id} /><button className="boton" type="submit">Publicar</button></form>
                  )}
                  {r.estado !== "rechazada" && (
                    <form action={rechazarResena}><input type="hidden" name="id" value={r.id} /><button className="boton-linea" type="submit">{r.estado === "aprobada" ? "Quitar de la página" : "Rechazar"}</button></form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function PaginaResenasAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Reseñas</h1>
      <p className="mt-2 text-sm text-niebla">Ninguna reseña se publica sin tu aprobación. Rechaza las que tengan insultos, datos personales, detalles sexuales explícitos o parezcan falsas.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
