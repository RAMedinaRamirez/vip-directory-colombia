import Link from "next/link";
import { Suspense } from "react";
import TarjetaTienda from "@/components/TarjetaTienda";
import { RUTA_REGISTRO_TIENDA } from "@/data/tiendas";
import { db, type ContactoNegocio, type EstadoTienda, type Tienda } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { urlLogo } from "@/lib/servidor/negocios";
import { exigirAdmin } from "@/lib/servidor/sesion";
import FotosAdmin from "../FotosAdmin";
import { eliminarTienda, mostrarTienda, ocultarTienda, quitarLogo } from "./acciones";

const estados: Array<[EstadoTienda, string]> = [["aprobado", "Publicadas"], ["retirado", "Ocultas"]];
const errores: Record<string, string> = {
  eliminar: "Escribe ELIMINAR para confirmar el borrado definitivo.",
};

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const estado = estados.find(([e]) => e === sp.estado)?.[0] ?? "aprobado";
  const todas = await db().buscar("tiendas", {}, { campo: "creado", desc: true }).catch((e) => { console.error("Tiendas", e); return null; });
  if (!todas) return <p className="mt-8 text-niebla">No pudimos leer las tiendas. Si es la primera vez, falta crear la tabla «tiendas» en Supabase.</p>;
  const porAprobar = (t: Tienda) => (t.fotos ?? []).filter((f) => !f.aprobada).length;
  const conFotos = todas.filter((t) => t.estado === estado && porAprobar(t)).length;
  const lista = todas.filter((t) => t.estado === estado).sort((a, b) => Number(!!porAprobar(b)) - Number(!!porAprobar(a)));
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
      {conFotos > 0 && <p className="mt-4 rounded-lg border border-champagne/40 bg-champagne/10 px-4 py-3 text-sm">Tiendas con fotos por aprobar: {conFotos}. Están de primeras.</p>}
      {lista.length === 0 && <p className="mt-10 text-niebla">No hay tiendas en este estado.</p>}
      <ul className="mt-6 space-y-6">
        {lista.map((t) => {
          // La tienda de prueba se creó a mano, sin datos de contacto.
          const contacto: ContactoNegocio = t.contacto_cifrado ? JSON.parse(descifrarTexto(t.contacto_cifrado)) : { nombre: "Creada por el administrador", correo: "" };
          return (
            <li key={t.id} className="grid gap-6 rounded-2xl border border-grafito p-5 lg:grid-cols-2">
              <div className="h-fit">
                <TarjetaTienda tienda={{ ...t.datos, logo: urlLogo("tiendas", t) }} />
              </div>
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-niebla">
                  Registró: <span className="text-marfil">{contacto.nombre}</span>{contacto.correo && ` · ${contacto.correo}`}<br />
                  {new Date(t.creado).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })} · IP {t.ip ?? "—"}<br />
                  Aceptó {t.consentimientos.length} autorizaciones: {t.consentimientos.map((c) => `${c.documento} (${c.version})`).join(", ")}
                  {t.motivo && <><br /><span className="text-red-300">{t.motivo}</span></>}
                </p>
                <FotosAdmin tabla="tiendas" id={t.id} fotos={t.fotos} />
                {t.logo_ruta && (
                  <form action={quitarLogo}><input type="hidden" name="id" value={t.id} /><button type="submit" className="text-sm text-red-300 hover:underline">Quitar logo</button></form>
                )}
                {t.estado === "aprobado" ? (
                  <form action={ocultarTienda} className="flex flex-wrap gap-3">
                    <input type="hidden" name="id" value={t.id} />
                    <input name="motivo" aria-label="Motivo" placeholder="Motivo (opcional)" className="campo min-w-40 flex-1" />
                    <button type="submit" className="boton-linea">Ocultar</button>
                  </form>
                ) : (
                  <form action={mostrarTienda}>
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" className="boton-linea">Volver a publicar</button>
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
      <p className="mt-2 text-sm text-niebla">Las tiendas se registran sin cuenta en <Link href={RUTA_REGISTRO_TIENDA} className="text-champagne hover:underline">{RUTA_REGISTRO_TIENDA}</Link> y se publican de inmediato, menos sus fotos, que esperan tu aprobación. Oculta o elimina las que no sean tiendas reales o usen la foto de una persona como logo.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
