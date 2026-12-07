import Link from "next/link";

export const metadata = { title: "Administración", robots: { index: false, follow: false } };

const secciones = [
  { href: "/admin/pagos", texto: "Pagos", activo: true },
  { href: "#", texto: "Moderación", activo: false },
  { href: "#", texto: "Perfiles", activo: false },
  { href: "#", texto: "Reportes", activo: false },
  { href: "#", texto: "Configuración", activo: false },
];

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-grafito pb-4">
        <div>
          <p className="font-label text-xs tracking-[.3em] text-champagne uppercase">Panel administrativo</p>
          <nav className="mt-3 flex flex-wrap gap-1" aria-label="Secciones del administrador">
            {secciones.map((s) =>
              s.activo ? (
                <Link key={s.texto} href={s.href} aria-current="page" className="rounded-full bg-champagne px-4 py-2 font-label text-sm text-onix">{s.texto}</Link>
              ) : (
                <span key={s.texto} className="rounded-full px-4 py-2 font-label text-sm text-niebla/60" title="Próximamente">{s.texto}</span>
              ),
            )}
          </nav>
        </div>
        <p className="text-xs text-niebla">Sesión de ejemplo: admin@ejemplo.co</p>
      </div>
      <p className="mt-3 text-xs text-niebla/80">Prototipo sin inicio de sesión. En producción el administrador requiere cuenta con rol, doble factor y bitácora de auditoría.</p>
      {children}
    </div>
  );
}
