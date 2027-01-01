import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { connection } from "next/server";
import { enlaceContacto } from "@/data/catalogo";
import { envios, RUTA_TIENDAS } from "@/data/tiendas";
import { tiendaPublica } from "@/lib/servidor/tiendas";

type Props = { params: Promise<{ slug: string }> };

const cargar = cache(async (slug: string) => {
  await connection();
  return tiendaPublica(slug);
});

export async function generateMetadata({ params }: Props) {
  const t = await cargar((await params).slug);
  if (!t) return { title: "Tienda no encontrada" };
  return { title: `${t.nombre}, sex shop en ${t.ciudad}`, description: t.descripcion.slice(0, 160), alternates: { canonical: `${RUTA_TIENDAS}/${t.slug}` } };
}

/** Página de una tienda. El mapa es un enlace y no un mapa incrustado: así no se comparten datos del visitante con terceros (ver /cookies). */
export default async function PaginaTienda({ params }: Props) {
  const t = await cargar((await params).slug);
  if (!t) notFound();

  const fisica = t.modalidad === "fisica";
  const wa = t.whatsapp ? enlaceContacto("whatsapp", { whatsapp: t.whatsapp }) : null;
  const mapa = fisica && t.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([t.direccion, t.ciudad, t.departamento, "Colombia"].join(", "))}`
    : "";
  const enlaces = [
    wa && { texto: "WhatsApp", detalle: "Escríbele a la tienda", href: `${wa.href}?text=${encodeURIComponent(`Hola, vi ${t.nombre} en Directorio VIP.`)}` },
    t.telefono && { texto: "Llamar", detalle: t.telefono, href: `tel:${t.telefono}` },
    t.sitio && { texto: "Página web", detalle: new URL(t.sitio).hostname.replace(/^www\./, ""), href: t.sitio },
    t.instagram && { texto: "Instagram", detalle: `@${t.instagram}`, href: `https://www.instagram.com/${t.instagram}` },
    mapa && { texto: "Cómo llegar", detalle: "Abrir en Google Maps", href: mapa },
  ].filter((e) => !!e);
  const datos = [
    fisica && t.direccion && ["Dirección", `${t.direccion}, ${t.ciudad}`],
    fisica && t.horario && ["Horario", t.horario],
    ["Envíos", envios.find((e) => e.clave === t.envios)?.texto ?? ""],
  ].filter((d): d is string[] => Array.isArray(d) && !!d[1]);

  return (
    <div className="mx-auto max-w-5xl px-5 pt-10">
      <Link href={RUTA_TIENDAS} className="text-sm text-champagne hover:underline">← Todos los sex shops</Link>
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
        </div>

        {enlaces.length > 0 && (
          <nav aria-label="Enlaces de la tienda" className="order-first lg:order-2">
            <ul className="space-y-3">
              {enlaces.map((e, i) => (
                <li key={e.texto}>
                  <a
                    href={e.href}
                    {...(e.href.startsWith("tel:") ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })}
                    className={`flex min-h-14 items-center justify-between gap-4 rounded-2xl border px-5 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne ${i === 0 ? "border-champagne bg-champagne text-onix hover:bg-champagne-claro" : "border-grafito bg-carbon hover:border-champagne"}`}
                  >
                    <span className="shrink-0 font-label tracking-wide">{e.texto}</span>
                    <span className={`min-w-0 truncate text-sm ${i === 0 ? "" : "text-niebla"}`}>{e.detalle}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <p className="mt-12 text-sm text-niebla">
        Directorio VIP publica este anuncio, pero no vende los productos. ¿Algo no está bien? <Link href="/ayuda#reportes" className="text-champagne hover:underline">Repórtalo</Link>.
      </p>
    </div>
  );
}
