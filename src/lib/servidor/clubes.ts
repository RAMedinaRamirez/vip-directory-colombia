import "server-only";
import type { ClubPublico } from "@/data/clubes";
import { db, type Club } from "./almacen";

const publico = (c: Club): ClubPublico => ({ ...c.datos, slug: c.slug });

export async function clubesPublicos(): Promise<ClubPublico[]> {
  return (await db().buscar("clubes", { estado: "publicado" }, { campo: "creado", desc: true })).map(publico);
}

export async function clubPublico(slug: string): Promise<ClubPublico | null> {
  const [c] = await db().buscar("clubes", { slug, estado: "publicado" });
  return c ? publico(c) : null;
}
