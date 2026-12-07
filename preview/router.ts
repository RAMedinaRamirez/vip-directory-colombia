/**
 * Enrutador por # para la vista previa de una sola página (artifact de Claude).
 * El # solo admite nombres simples, así que la ruta se codifica así:
 *   /                -> (vacío)
 *   /modelos/x       -> #modelos-x
 *   /colombia/x      -> #colombia-x
 *   /admin/pagos     -> #admin-pagos
 *   /planes          -> #planes
 * Los parámetros (?ciudad=...) y los anclajes (#ciudades) se guardan en memoria.
 */
import { useSyncExternalStore } from "react";

export interface Ruta {
  path: string;
  search: string;
  ancla: string;
}

const prefijos = ["modelos", "colombia", "admin"];

export function aHash(path: string): string {
  const partes = path.split("/").filter(Boolean);
  return partes.join("-");
}

export function deHash(hash: string): string {
  const h = hash.replace(/^#/, "");
  if (!h) return "/";
  for (const p of prefijos) {
    if (h.startsWith(p + "-")) return `/${p}/${h.slice(p.length + 1)}`;
  }
  return `/${h}`;
}

let actual: Ruta = { path: "/", search: "", ancla: "" };
const oyentes = new Set<() => void>();

function avisar() {
  oyentes.forEach((o) => o());
}

export function iniciar() {
  actual = { path: deHash(location.hash), search: "", ancla: "" };
  window.addEventListener("hashchange", () => {
    const path = deHash(location.hash);
    if (path !== actual.path) {
      actual = { path, search: "", ancla: "" };
      avisar();
      window.scrollTo(0, 0);
    }
  });
}

export function navegar(href: string, reemplazar = false) {
  const u = new URL(href, "https://x.invalid");
  const path = u.pathname.replace(/\/$/, "") || "/";
  const mismo = path === actual.path;
  actual = { path, search: u.search, ancla: u.hash.replace(/^#/, "") };
  const nuevo = aHash(path);
  try {
    if (reemplazar) history.replaceState(null, "", nuevo ? `#${nuevo}` : location.pathname);
    else if (location.hash.replace(/^#/, "") !== nuevo) location.hash = nuevo;
  } catch {}
  avisar();
  requestAnimationFrame(() => {
    if (actual.ancla) document.getElementById(actual.ancla)?.scrollIntoView({ behavior: "smooth" });
    else if (!mismo || !reemplazar) window.scrollTo(0, 0);
  });
}

function suscribir(o: () => void) {
  oyentes.add(o);
  return () => oyentes.delete(o);
}

export function useRuta(): Ruta {
  return useSyncExternalStore(suscribir, () => actual);
}
