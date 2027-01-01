import Link from "next/link";
import { ciudadesPrincipales } from "@/data/colombia";
import { slugify } from "@/lib/slug";

export default function Pie() {
  return (
    <footer className="mt-24 border-t border-grafito bg-carbon">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/logo-vertical-fondo-oscuro.svg" alt="VIP Directory Colombia" className="h-24 w-auto" />
          <p className="mt-5 text-sm leading-relaxed text-niebla">
            Directorio publicitario independiente. No somos agencia, no gestionamos citas ni intermediamos pagos por
            servicios personales. Solo personas mayores de 18 años con identidad verificada.
          </p>
        </div>
        <div>
          <h3 className="font-label text-sm tracking-widest text-champagne uppercase">Ciudades</h3>
          <ul className="mt-4 grid grid-cols-2 gap-y-2 text-sm text-niebla">
            {ciudadesPrincipales.slice(0, 10).map((c) => (
              <li key={c}>
                <Link href={`/colombia/${slugify(c)}`} className="hover:text-marfil">{c}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-label text-sm tracking-widest text-champagne uppercase">Plataforma</h3>
          <ul className="mt-4 space-y-2 text-sm text-niebla">
            <li><Link href="/publica-gratis" className="hover:text-marfil">Publica gratis · Fundadoras</Link></li>
            <li><Link href="/registro" className="hover:text-marfil">Publicar perfil</Link></li>
            <li><Link href="/registro-tienda" className="hover:text-marfil">Registrar un sex shop</Link></li>
            <li><Link href="/planes" className="hover:text-marfil">Planes y precios</Link></li>
            <li><Link href="/ingresar" className="hover:text-marfil">Panel de modelos</Link></li>
            <li><Link href="/ayuda" className="hover:text-marfil">Ayuda y soporte</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-label text-sm tracking-widest text-champagne uppercase">Legal</h3>
          <ul className="mt-4 space-y-2 text-sm text-niebla">
            <li><Link href="/terminos" className="hover:text-marfil">Términos y condiciones</Link></li>
            <li><Link href="/privacidad" className="hover:text-marfil">Política de privacidad</Link></li>
            <li><Link href="/cookies" className="hover:text-marfil">Política de cookies</Link></li>
            <li><Link href="/ayuda#reportes" className="hover:text-marfil">Reportar contenido</Link></li>
            <li><Link href="/ayuda#eliminacion" className="hover:text-marfil">Solicitar eliminación</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-grafito px-5 py-5 text-center text-xs text-niebla/70">
        © 2026 VIP Directory Colombia · Contenido exclusivo para mayores de 18 años
      </div>
    </footer>
  );
}
