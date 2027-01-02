import Link from "next/link";
import { salir } from "../acciones";
import MarcaAutomatica from "../MarcaAutomatica";

const secciones = [
  { href: "/admin", texto: "Registros" },
  { href: "/admin/tiendas", texto: "Sex shops" },
  { href: "/admin/clubes", texto: "Clubes y reservados" },
  { href: "/admin/reportes", texto: "Reportes" },
  { href: "/admin/administradores", texto: "Administradores" },
  { href: "/admin/cuenta", texto: "Mi cuenta" },
  { href: "/admin/recargas", texto: "Recargas" },
  { href: "/admin/resenas", texto: "Reseñas" },
  { href: "/admin/pagos", texto: "Pagos (prototipo)" },
];

export default function LayoutPrivado({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-grafito pb-4">
        <div>
          <p className="font-label text-xs tracking-[.3em] text-champagne uppercase">Panel administrativo</p>
          <nav className="mt-3 flex flex-wrap gap-1" aria-label="Secciones del administrador">
            {secciones.map((s) => (
              <Link key={s.href} href={s.href} className="rounded-full border border-grafito px-4 py-2 font-label text-sm text-marfil hover:border-champagne">{s.texto}</Link>
            ))}
          </nav>
        </div>
        <form action={salir}>
          <button type="submit" className="font-label text-sm text-niebla hover:text-champagne">Cerrar sesión</button>
        </form>
      </div>
      {children}
      <MarcaAutomatica />
    </>
  );
}
