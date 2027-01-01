import Link from "next/link";
import { Suspense } from "react";
import TarjetaTienda from "@/components/TarjetaTienda";
import { RUTA_REGISTRO_TIENDA } from "@/data/tiendas";
import { db, type ContactoTienda, type EstadoTienda } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { exigirAdmin } from "@/lib/servidor/sesion";
import FormAccion from "../FormAccion";
import { aprobarTienda, eliminarTienda, quitarLogo, rechazarTienda, retirarTienda } from "./acciones";

const estados: Array<[EstadoTienda, string]> = [["pendiente", "Por revisar"], ["aprobado", "Publicadas"], ["rechazado", "Rechazadas"], ["retirado", "Retiradas"]];
const errores: Record<string, string> = {
  confirmar: "Marca las dos comprobaciones antes de aprobar.",
  eliminar: "Escribe ELIMINAR para confirmar el borrado definitivo.",
};

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const estado = estados.find(([e]) => e === sp.estado)?.[0] ?? "pendiente";
  const todas = await db().buscar("tiendas", {}, { campo: "creado", desc: true }).catch((e) => { console.error("Tiendas", e); return null; });
  if (!todas) return <p className="mt-8 text-niebla">No pudimos leer las tiendas. Si es la primera vez, falta crear la tabla «tiendas» en Supabase.</p>;
  const lista = todas.filter((t) => t.estado === estado);
  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Estados">
        {estados.map(([e, t]) => (
          <Link key={e} href={`/admin/tiendas?estado=${e}`} aria-current={e === estado ? "page" : undefined}
            className={`rounded-full px-4 py-2 font-label text-sm ${e === estado ? "bg-champagne text-onix" : "border border-grafito text-niebla hover:text-marfil"}`}>
            {t} · {todas.filter((x) => x.estado === e).length}
          </Link>
        ))}
      </nav>
      {sp.error && errores[sp.error] && <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errores[sp.error]}</p>}
      {lista.length === 0 && <p className="mt-10 text-niebla">No hay tiendas en este estado.</p>}
      <ul className="mt-6 space-y-6">
        {lista.map((t) => {
          const contacto = JSON.parse(descifrarTexto(t.contacto_cifrado)) as ContactoTienda;
          return (
            <li key={t.id} className="grid gap-6 rounded-2xl border border-grafito p-5 lg:grid-cols-2">
              <div>
                <TarjetaTienda tienda={{ ...t.datos, logo: t.logo_ruta ? `/api/tiendas/logo/${t.id}` : undefined }} />
              </div>
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-niebla">
                  Registró: <span className="text-marfil">{contacto.nombre}</span>{contacto.correo && ` · ${contacto.correo}`}<br />
                  {new Date(t.creado).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })} · IP {t.ip ?? "—"}<br />
                  Aceptó {t.consentimientos.length} autorizaciones: {t.consentimientos.map((c) => `${c.documento} (${c.version})`).join(", ")}
                  {t.motivo && <><br /><span className="text-red-300">{t.motivo}</span></>}
                </p>
                {t.estado !== "aprobado" && (
                  <FormAccion accion={aprobarTienda} boton="Aprobar y publicar" claseBoton="boton mt-4 w-full">
                    <input type="hidden" name="id" value={t.id} />
                    <label className="flex gap-3 text-sm"><input type="checkbox" name="confirmo_tienda" value="si" required className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" /> Comprobé que es una tienda de productos real (página, redes o llamada), no el anuncio de una persona.</label>
                    <label className="mt-3 flex gap-3 text-sm"><input type="checkbox" name="confirmo_contenido" value="si" required className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" /> El logo no es la foto de una persona y el texto no ofrece servicios personales.</label>
                  </FormAccion>
                )}
                {t.logo_ruta && (
                  <form action={quitarLogo}><input type="hidden" name="id" value={t.id} /><button type="submit" className="text-sm text-red-300 hover:underline">Quitar logo</button></form>
                )}
                {(t.estado === "pendiente" || t.estado === "aprobado") && (
                  <form action={t.estado === "aprobado" ? retirarTienda : rechazarTienda} className="flex flex-wrap gap-3">
                    <input type="hidden" name="id" value={t.id} />
                    <input name="motivo" aria-label="Motivo" placeholder="Motivo" className="campo min-w-40 flex-1" />
                    <button type="submit" className="boton-linea">{t.estado === "aprobado" ? "Despublicar" : "Rechazar"}</button>
                  </form>
                )}
                <details className="text-sm">
                  <summary className="cursor-pointer text-red-200">Eliminar definitivamente</summary>
                  <form action={eliminarTienda} className="mt-3 flex flex-wrap gap-3">
                    <input type="hidden" name="id" value={t.id} />
                    <input name="confirmar" aria-label="Escribe ELIMINAR" placeholder="Escribe ELIMINAR" className="campo min-w-40 flex-1" />
                    <button type="submit" className="boton-linea">Eliminar</button>
                  </form>
                </details>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function PaginaTiendasAdmin({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Sex shops</h1>
      <p className="mt-2 text-sm text-niebla">Las tiendas se registran sin cuenta en <Link href={RUTA_REGISTRO_TIENDA} className="text-champagne hover:underline">{RUTA_REGISTRO_TIENDA}</Link>. Ninguna se publica sin tu aprobación.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
