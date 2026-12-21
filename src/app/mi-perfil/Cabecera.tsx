import Link from "next/link";
import type { Registro } from "@/lib/servidor/almacen";

const estados: Record<string, { t: string; d: string; color: string }> = {
  pendiente: { t: "En revisión", d: "Estamos revisando tu identidad y tu perfil. Te avisaremos por correo.", color: "border-champagne/50 text-champagne" },
  aprobado: { t: "Publicado", d: "Tu perfil está visible en el directorio.", color: "border-emerald-400/50 text-emerald-300" },
  rechazado: { t: "Necesita cambios", d: "Corrige lo indicado en «Editar perfil» y guarda: tu perfil volverá a revisión.", color: "border-red-400/50 text-red-300" },
  retirado: { t: "Retirado", d: "Tu perfil no está visible. Escríbenos desde Ayuda si tienes preguntas.", color: "border-grafito text-niebla" },
};

/** Encabezado de Mi perfil: título, estado pequeño arriba a la derecha y pestañas. */
export default function Cabecera({ r, correo, activa }: { r: Registro; correo: string; activa: "cuenta" | "editar" }) {
  const e = estados[r.estado] ?? estados.pendiente;
  const pestanas = [
    { id: "cuenta", href: "/mi-perfil", texto: "Mi cuenta" },
    { id: "editar", href: "/mi-perfil/editar", texto: "Editar perfil" },
  ] as const;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-label text-xs tracking-[.25em] text-niebla uppercase">{correo}</p>
          <h1 className="mt-1 font-display text-4xl">{r.perfil.artistico || "Mi perfil"}</h1>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span title={e.d} className={`rounded-full border px-3 py-1 font-label text-[11px] tracking-widest uppercase ${e.color}`}>● {e.t}</span>
          <div className="flex flex-wrap items-center justify-end gap-2 font-label text-xs tracking-widest uppercase">
            {r.estado === "aprobado" && (
              <Link href={`/modelos/${r.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-champagne/50 px-4 text-champagne hover:bg-champagne/10">
                Ver mi perfil
              </Link>
            )}
            <form action="/mi-perfil/salir" method="post">
              <button className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-grafito px-4 text-marfil uppercase hover:border-red-300/60 hover:text-red-200">
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 4H4v12h4M12 6l4 4-4 4M16 10H8" /></svg>
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </div>

      {r.estado === "rechazado" && r.motivo && (
        <p className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm">Necesita cambios: {r.motivo}</p>
      )}
      {r.perfil_pendiente && (
        <p className="mt-4 rounded-lg border border-champagne/30 bg-champagne/5 px-4 py-3 text-sm">
          Tienes cambios esperando revisión. Mientras tanto se sigue mostrando la versión aprobada.
        </p>
      )}

      <nav className="mt-6 flex gap-1 border-b border-grafito" aria-label="Secciones de Mi perfil">
        {pestanas.map((p) => (
          <Link
            key={p.id}
            href={p.href}
            aria-current={activa === p.id ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-3 font-label text-sm tracking-widest uppercase transition ${
              activa === p.id ? "border-champagne text-champagne" : "border-transparent text-niebla hover:text-marfil"
            }`}
          >
            {p.texto}
          </Link>
        ))}
      </nav>
    </>
  );
}
