import Link from "next/link";
import { connection } from "next/server";
import TarjetaResena from "@/components/TarjetaResena";
import { resenasPublicas } from "@/lib/servidor/resenas";

export const metadata = { title: "Reseñas de clientes", description: "Opiniones de clientes sobre los perfiles del directorio, leídas por nuestro equipo antes de publicarse." };

const POR_PAGINA = 24;

export default async function PaginaResenas({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  await connection();
  const todas = await resenasPublicas();
  const paginas = Math.max(1, Math.ceil(todas.length / POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Math.floor(Number((await searchParams).pagina)) || 1));
  const lista = todas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-12">
      <h1 className="font-display text-5xl">Reseñas de clientes</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-niebla">
        Opiniones sobre los perfiles del directorio. Leemos cada una antes de publicarla. Para escribir la tuya, abre el perfil de la modelo y elige «Escribir una reseña».
      </p>
      {lista.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-grafito p-12 text-center">
          <p className="font-display text-2xl">Todavía no hay reseñas publicadas</p>
          <Link href="/buscar" className="boton mt-6">Ver el directorio</Link>
        </div>
      ) : (
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {lista.map((r) => <TarjetaResena key={r.id} resena={r} perfil={r} />)}
        </ul>
      )}
      {paginas > 1 && (
        <nav aria-label="Páginas de reseñas" className="mt-8 flex items-center justify-center gap-4 text-sm text-niebla">
          {pagina > 1 && <Link className="boton-linea" href={`/resenas?pagina=${pagina - 1}`}>Anterior</Link>}
          <span>Página {pagina} de {paginas}</span>
          {pagina < paginas && <Link className="boton-linea" href={`/resenas?pagina=${pagina + 1}`}>Siguiente</Link>}
        </nav>
      )}
    </div>
  );
}
