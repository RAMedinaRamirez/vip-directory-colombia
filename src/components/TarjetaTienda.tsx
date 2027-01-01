import { envios, type DatosTienda } from "@/data/tiendas";
import { enlaceContacto } from "@/data/catalogo";

type Vista = Partial<DatosTienda> & { logo?: string };

/** Anuncio de una tienda. La usan la página de sex shops y la vista previa del formulario. */
export default function TarjetaTienda({ tienda: t, previa = false }: { tienda: Vista; previa?: boolean }) {
  const wa = t.whatsapp ? enlaceContacto("whatsapp", { whatsapp: t.whatsapp }) : null;
  const lugar = [t.ciudad, t.departamento].filter(Boolean).join(", ");
  const envio = t.envios && t.envios !== "no" ? envios.find((e) => e.clave === t.envios)!.texto.toLowerCase() : "";
  const externo = { target: "_blank", rel: "noopener noreferrer nofollow" };
  return (
    <article className="flex h-full flex-col rounded-2xl border border-grafito bg-carbon p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-grafito bg-onix">
          {t.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.logo} alt={`Logo de ${t.nombre || "la tienda"}`} className="h-full w-full object-contain" />
          ) : (
            <span aria-hidden="true" className="font-display text-4xl text-champagne">{(t.nombre || "T").trim().charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-tight break-words">{t.nombre || "Nombre de la tienda"}</h3>
          <p className="mt-1 text-sm text-niebla">{lugar || "Ciudad"}</p>
          {t.modalidad && (
            <p className="mt-2 inline-block rounded-full border border-champagne/50 px-3 py-0.5 font-label text-xs tracking-wide text-champagne">
              {t.modalidad === "fisica" ? "Local físico" : "Tienda virtual"}
            </p>
          )}
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed break-words whitespace-pre-line text-niebla">{t.descripcion || "Aquí aparece la descripción de la tienda."}</p>
      {!!t.productos?.length && <p className="mt-3 text-sm text-champagne-claro">{t.productos.join(" · ")}</p>}
      <dl className="mt-4 space-y-1.5 text-sm">
        {t.modalidad === "fisica" && t.direccion && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Dirección:</dt><dd className="min-w-0 break-words">{t.direccion}</dd></div>}
        {t.modalidad === "fisica" && t.horario && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Horario:</dt><dd className="min-w-0 break-words">{t.horario}</dd></div>}
        {envio && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Envíos:</dt><dd>{envio}</dd></div>}
        {t.telefono && <div className="flex gap-2"><dt className="shrink-0 text-niebla">Teléfono:</dt><dd><a href={`tel:${t.telefono}`} className="hover:text-champagne">{t.telefono}</a></dd></div>}
      </dl>
      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 font-label text-sm text-champagne" inert={previa || undefined}>
        {wa && <a href={wa.href} {...externo} className="hover:underline">WhatsApp</a>}
        {t.sitio && <a href={t.sitio} {...externo} className="hover:underline">Página web</a>}
        {t.instagram && <a href={`https://www.instagram.com/${t.instagram}`} {...externo} className="hover:underline">Instagram</a>}
      </div>
    </article>
  );
}
