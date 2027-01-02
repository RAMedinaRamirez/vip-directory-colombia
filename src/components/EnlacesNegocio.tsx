import { enlaceContacto } from "@/data/catalogo";

interface Negocio {
  nombre: string;
  departamento: string;
  ciudad: string;
  /** Vacía si no atiende en un local: entonces no hay «Cómo llegar». */
  direccion: string;
  whatsapp: string;
  telefono: string;
  sitio: string;
  instagram: string;
  correo?: string;
}

/**
 * Botones de contacto de un negocio (tienda o club). «Cómo llegar» abre Google Maps aparte; el mapa dentro
 * de la página (MapaNegocio) solo se carga si el visitante lo pide (ver /cookies).
 */
export default function EnlacesNegocio({ negocio: n, titulo, inactivo }: { negocio: Negocio; titulo: string; inactivo?: boolean }) {
  const wa = n.whatsapp ? enlaceContacto("whatsapp", { whatsapp: n.whatsapp }) : null;
  const mapa = n.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([n.direccion, n.ciudad, n.departamento, "Colombia"].join(", "))}`
    : "";
  const enlaces = [
    wa && { texto: "WhatsApp", detalle: "Escribir ahora", href: `${wa.href}?text=${encodeURIComponent(`Hola, vi ${n.nombre} en Directorio VIP.`)}` },
    n.telefono && { texto: "Llamar", detalle: n.telefono, href: `tel:${n.telefono}` },
    n.sitio && { texto: "Página web", detalle: new URL(n.sitio).hostname.replace(/^www\./, ""), href: n.sitio },
    n.instagram && { texto: "Instagram", detalle: `@${n.instagram}`, href: `https://www.instagram.com/${n.instagram}` },
    n.correo && { texto: "Correo", detalle: n.correo, href: `mailto:${n.correo}` },
    mapa && { texto: "Cómo llegar", detalle: "Abrir en Google Maps", href: mapa },
  ].filter((e) => !!e);
  if (!enlaces.length) return null;
  return (
    <nav aria-label={titulo} className="order-first lg:order-2" inert={inactivo || undefined}>
      <ul className="space-y-3">
        {enlaces.map((e, i) => (
          <li key={e.texto}>
            <a
              href={e.href}
              {...(/^(tel|mailto):/.test(e.href) ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })}
              className={`flex min-h-14 items-center justify-between gap-4 rounded-2xl border px-5 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne ${i === 0 ? "border-champagne bg-champagne text-onix hover:bg-champagne-claro" : "border-grafito bg-carbon hover:border-champagne"}`}
            >
              <span className="shrink-0 font-label tracking-wide">{e.texto}</span>
              <span className={`min-w-0 truncate text-sm ${i === 0 ? "" : "text-niebla"}`}>{e.detalle}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
