import Link from "next/link";
import EnlacesNegocio from "@/components/EnlacesNegocio";
import FotosNegocio from "@/components/FotosNegocio";
import MapaNegocio from "@/components/MapaNegocio";
import { envios, RUTA_REGISTRO_NEGOCIO, RUTA_TIENDAS, type TiendaPublica } from "@/data/tiendas";

/** Página completa de una tienda. También sirve para el anuncio de ejemplo, con los botones de contacto sin efecto. */
export default function FichaTienda({ tienda: t, ejemplo = false }: { tienda: TiendaPublica; ejemplo?: boolean }) {
  const fisica = t.modalidad === "fisica";
  const datos = [
    fisica && t.direccion && ["Dirección", `${t.direccion}, ${t.ciudad}`],
    fisica && t.horario && ["Horario", t.horario],
    ["Envíos", envios.find((e) => e.clave === t.envios)?.texto ?? ""],
  ].filter((d): d is string[] => Array.isArray(d) && !!d[1]);

  return (
    <div className="mx-auto max-w-5xl px-5 pt-10">
      {ejemplo
        ? <p className="rounded-xl border border-champagne/50 bg-champagne/10 px-4 py-3 text-sm">Este es un ejemplo de cómo se ve un anuncio. La tienda, las fotos y los datos son inventados. <Link href={RUTA_REGISTRO_NEGOCIO} className="text-champagne hover:underline">Registrar mi negocio</Link></p>
        : <Link href={RUTA_TIENDAS} className="text-sm text-champagne hover:underline">← Todos los sex shops</Link>}
      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-grafito bg-carbon sm:h-36 sm:w-36">
          {t.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.logo} alt={`Logo de ${t.nombre}`} className="h-full w-full object-contain" />
          ) : (
            <span aria-hidden="true" className="font-display text-6xl text-champagne">{t.nombre.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-4xl leading-tight break-words sm:text-5xl">{t.nombre}</h1>
          <p className="mt-2 text-niebla">{t.ciudad === "Bogotá" ? t.departamento : `${t.ciudad}, ${t.departamento}`}</p>
          <p className="mt-3 inline-block rounded-full border border-champagne/50 px-3 py-0.5 font-label text-xs tracking-wide text-champagne">{fisica ? "Local físico" : "Tienda virtual"}</p>
        </div>
      </header>
      <FotosNegocio nombre={t.nombre} fachada={t.fachada} fotos={t.fotos} />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 lg:order-1">
          <h2 className="font-display text-2xl">Sobre la tienda</h2>
          <p className="mt-3 leading-relaxed break-words whitespace-pre-line text-niebla">{t.descripcion}</p>
          {t.productos.length > 0 && (
            <>
              <h2 className="mt-8 font-display text-2xl">Qué vende</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {t.productos.map((p) => <li key={p} className="rounded-full border border-grafito bg-carbon px-4 py-1.5 text-sm text-champagne-claro">{p}</li>)}
              </ul>
            </>
          )}
          <h2 className="mt-8 font-display text-2xl">Información</h2>
          <dl className="mt-3 divide-y divide-grafito border-y border-grafito">
            {datos.map(([k, v]) => (
              <div key={k} className="flex gap-4 py-3">
                <dt className="w-24 shrink-0 text-niebla">{k}</dt>
                <dd className="min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {fisica && t.direccion && <MapaNegocio nombre={t.nombre} lugar={[t.direccion, t.ciudad, t.ciudad !== "Bogotá" && t.departamento, "Colombia"].filter(Boolean).join(", ")} />}
        </div>

        <EnlacesNegocio titulo="Enlaces de la tienda" negocio={{ ...t, direccion: fisica ? t.direccion : "" }} inactivo={ejemplo} />
      </div>
      {!ejemplo && <p className="mt-12 text-sm text-niebla">
        Directorio VIP publica este anuncio, pero no vende los productos. ¿Algo no está bien? <Link href="/ayuda#reportes" className="text-champagne hover:underline">Repórtalo</Link>.
      </p>}
    </div>
  );
}
