import Link from "next/link";
import { Suspense } from "react";
import EnlacesNegocio from "@/components/EnlacesNegocio";
import TarjetaClub from "@/components/TarjetaClub";
import { RUTA_CLUBES, RUTA_REGISTRO_CLUB } from "@/data/clubes";
import { db, type ContactoNegocio, type EstadoClub } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { urlLogo } from "@/lib/servidor/negocios";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { cambiarEstadoClub, eliminarClub, quitarLogoClub } from "./acciones";
import FotosAdmin from "../FotosAdmin";
import FormularioClub from "./FormularioClub";

const estados: Array<[EstadoClub, string]> = [["pendiente", "Por revisar"], ["publicado", "Publicados"], ["oculto", "Ocultos"]];

async function Lista({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const todos = await db().buscar("clubes", {}, { campo: "creado", desc: true }).catch((e) => { console.error("Clubes", e); return null; });
  if (!todos) return <p className="mt-8 text-niebla">No pudimos leer los lugares. Si es la primera vez, falta crear la tabla «clubes» en Supabase.</p>;
  const estado = estados.find(([e]) => e === sp.estado)?.[0] ?? (todos.some((c) => c.estado === "pendiente") ? "pendiente" : "publicado");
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
        {lista.map((c) => {
          const contacto: ContactoNegocio | null = c.contacto_cifrado ? JSON.parse(descifrarTexto(c.contacto_cifrado)) : null;
          return (
          <li key={c.id} className="rounded-2xl border border-grafito p-5">
            <div className="grid gap-6 lg:grid-cols-2">
              <TarjetaClub club={{ ...c.datos, logo: urlLogo("clubes", c) }} />
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-niebla">
                  {contacto ? <>Registró: <span className="text-marfil">{contacto.nombre}</span>{contacto.correo && ` · ${contacto.correo}`}</> : <>Lo agregó {c.creado_por}</>}<br />
                  {new Date(c.creado).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })}{c.ip && ` · IP ${c.ip}`}
                  {c.consentimientos.length > 0 && <><br />Aceptó {c.consentimientos.length} autorizaciones: {c.consentimientos.map((x) => `${x.documento} (${x.version})`).join(", ")}</>}
                </p>
                <EnlacesNegocio titulo={`Contacto de ${c.datos.nombre}`} negocio={c.datos} />
                <FotosAdmin tabla="clubes" id={c.id} fotos={c.fotos} />
                {c.estado === "pendiente" && c.fotos?.length > 0 && <p className="text-sm text-niebla">Al publicar el lugar también apruebas las fotos que queden.</p>}
                <div className="flex flex-wrap items-center gap-3">
                  <form action={cambiarEstadoClub}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="estado" value={c.estado === "publicado" ? "oculto" : "publicado"} />
                    <button type="submit" className={c.estado === "pendiente" ? "boton" : "boton-linea"}>{c.estado === "publicado" ? "Ocultar" : c.estado === "pendiente" ? "Publicar" : "Volver a publicar"}</button>
                  </form>
                  {c.estado === "publicado" && <Link href={`${RUTA_CLUBES}/${c.slug}`} className="boton-linea">Ver página</Link>}
                  {c.logo_ruta && (
                    <form action={quitarLogoClub}><input type="hidden" name="id" value={c.id} /><button type="submit" className="text-sm text-red-300 hover:underline">Quitar logo</button></form>
                  )}
                </div>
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
          );
        })}
      </ul>
    </>
  );
}

export default function PaginaClubesAdmin({ searchParams }: { searchParams: Promise<{ estado?: string; error?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Clubes y reservados</h1>
      <p className="mt-2 text-sm text-niebla">Los dueños registran su lugar en <Link href={RUTA_REGISTRO_CLUB} className="text-champagne hover:underline">Registrar mi negocio</Link> y no se ve hasta que lo publiques aquí. Publica solo lugares reales que no anuncien a personas.</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
