"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import { ordenar, perfiles as ejemplos, valoresUnicos, type Orden, type Perfil } from "@/data/perfiles";
import { caracteristicas, categoriasPersona, clavesCaracteristicas, servicios, type ClaveCaracteristica } from "@/data/catalogo";

interface Filtros {
  departamento: string;
  ciudad: string;
  edadMin: number;
  edadMax: number;
  nacionalidad: string;
  estaturaMin: number;
  categoria: string;
  atributos: Partial<Record<ClaveCaracteristica, string>>;
  servicios: string[];
  verificadas: boolean;
  premium: boolean;
  conFotos: boolean;
  conVideos: boolean;
  orden: Orden;
}

export default function Directorio({ ciudadFija, perfiles = ejemplos }: { ciudadFija?: { nombre: string; departamento: string }; perfiles?: Perfil[] }) {
  const nacionalidades = useMemo(() => valoresUnicos(perfiles, "nacionalidad"), [perfiles]);
  const sp = useSearchParams();
  const router = useRouter();
  const [panel, setPanel] = useState(false);
  const [f, setF] = useState<Filtros>({
    departamento: ciudadFija?.departamento ?? sp.get("departamento") ?? "",
    ciudad: ciudadFija?.nombre ?? sp.get("ciudad") ?? "",
    edadMin: 18,
    edadMax: 60,
    nacionalidad: "",
    estaturaMin: 0,
    categoria: categoriasPersona.includes(sp.get("categoria") ?? "") ? sp.get("categoria")! : "",
    atributos: {},
    servicios: [],
    verificadas: sp.get("verificadas") === "1",
    premium: false,
    conFotos: false,
    conVideos: false,
    orden: (sp.get("orden") as Orden) || "destacados",
  });

  const filaFiltros = useRef<HTMLDivElement>(null);
  const botonPanel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!panel) return;
    const fuera = (e: PointerEvent) => { if (!filaFiltros.current?.contains(e.target as Node)) setPanel(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { setPanel(false); botonPanel.current?.focus(); } };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [panel]);

  function cambiar<K extends keyof Filtros>(k: K, v: Filtros[K]) {
    setF((prev) => ({ ...prev, [k]: v }));
  }

  const resultados = useMemo(() => {
    const lista = perfiles.filter(
      (p) =>
        p.edad >= 18 &&
        (!f.departamento || p.departamento === f.departamento) &&
        (!f.ciudad || p.ciudad === f.ciudad) &&
        p.edad >= f.edadMin &&
        p.edad <= f.edadMax &&
        (!f.nacionalidad || p.nacionalidad === f.nacionalidad) &&
        p.estatura >= f.estaturaMin &&
        (!f.categoria || p.categoria === f.categoria) &&
        clavesCaracteristicas.every((k) => !f.atributos[k] || p.atributos[k] === f.atributos[k]) &&
        f.servicios.every((x) => p.servicios.includes(x)) &&
        (!f.verificadas || p.verificado) &&
        (!f.premium || p.plan !== "gratuito") &&
        (!f.conFotos || p.fotos > 0) &&
        (!f.conVideos || p.videos > 0),
    );
    return ordenar(lista, f.orden);
  }, [f, perfiles]);

  function limpiar() {
    setF({
      departamento: ciudadFija?.departamento ?? "",
      ciudad: ciudadFija?.nombre ?? "",
      edadMin: 18, edadMax: 60, nacionalidad: "", estaturaMin: 0, categoria: "", atributos: {}, servicios: [],
      verificadas: false, premium: false, conFotos: false, conVideos: false, orden: "destacados",
    });
    if (!ciudadFija) router.replace("/buscar");
  }

  /** Cuántos filtros avanzados están puestos: con el menú cerrado no se verían. */
  const avanzados =
    (!ciudadFija && (f.departamento || f.ciudad) ? 1 : 0) + (f.edadMin > 18 || f.edadMax !== 60 ? 1 : 0) + (f.nacionalidad ? 1 : 0) +
    (f.estaturaMin ? 1 : 0) + clavesCaracteristicas.filter((k) => f.atributos[k]).length + f.servicios.length;

  const rapidos: Array<[keyof Filtros, string]> = [
    ["verificadas", "Verificadas"],
    ["premium", "Premium y VIP"],
    ["conVideos", "Con videos"],
    ["conFotos", "Con fotos"],
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 pt-6">
      {/* La página empieza en los filtros (decisión del dueño). El título se ve solo en las páginas de ciudad; aquí queda para lectores de pantalla y buscadores. */}
      {ciudadFija ? (
        <div className="mb-6">
          <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">{ciudadFija.departamento}</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">Perfiles en {ciudadFija.nombre}</h1>
        </div>
      ) : (
        <h1 className="sr-only">{f.ciudad ? `Perfiles en ${f.ciudad}` : "Todos los perfiles"}</h1>
      )}

      {/* Categorías */}
      <nav aria-label="Categorías" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {["", ...categoriasPersona].map((c) => {
          const activo = f.categoria === c;
          return (
            <button
              key={c || "todas"}
              type="button"
              aria-pressed={activo}
              onClick={() => cambiar("categoria", c)}
              className={`min-h-10 shrink-0 rounded-lg border px-4 font-label text-sm tracking-wide whitespace-nowrap transition ${activo ? "border-champagne bg-champagne/15 text-champagne-claro" : "border-grafito text-niebla hover:border-champagne/60 hover:text-marfil"}`}
            >
              {c || "Todas"}
            </button>
          );
        })}
      </nav>

      {/* Filtros rápidos y menú de filtros avanzados */}
      <div ref={filaFiltros} className="relative mt-4 flex flex-wrap gap-2">
        {rapidos.map(([k, t]) => {
          const activo = f[k] as boolean;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={activo}
              onClick={() => cambiar(k, !activo as never)}
              className={`min-h-10 rounded-full border px-4 font-label text-sm tracking-wide transition ${activo ? "border-champagne bg-champagne text-onix" : "border-grafito text-niebla hover:border-champagne/60 hover:text-marfil"}`}
            >
              {t}
            </button>
          );
        })}
        <button
          ref={botonPanel}
          type="button"
          onClick={() => setPanel(!panel)}
          aria-expanded={panel}
          aria-controls="filtros-avanzados"
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 font-label text-sm tracking-wide transition ${panel || avanzados ? "border-champagne text-champagne-claro" : "border-grafito text-niebla hover:border-champagne/60 hover:text-marfil"}`}
        >
          Filtros avanzados{avanzados > 0 && ` (${avanzados})`}
          <svg viewBox="0 0 12 8" aria-hidden="true" className={`h-2 w-3 transition ${panel ? "rotate-180" : ""}`}><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>

        <div
          id="filtros-avanzados"
          role="group"
          aria-label="Filtros avanzados"
          className={`${panel ? "grid" : "hidden"} absolute inset-x-0 top-full z-[35] mt-2 max-h-[70vh] items-start gap-5 overflow-y-auto overscroll-contain rounded-2xl border border-champagne/40 bg-carbon p-5 shadow-2xl shadow-black sm:grid-cols-2 lg:grid-cols-4`}
        >
          {!ciudadFija && (
            <SelectorUbicacion
              departamento={f.departamento}
              ciudad={f.ciudad}
              idPrefijo="filtro"
              onCambio={(d, c) => setF((p) => ({ ...p, departamento: d, ciudad: c }))}
            />
          )}
          <fieldset>
            <legend className="etiqueta">Edad (solo mayores de 18)</legend>
            <div className="grid grid-cols-2 gap-3">
              <input aria-label="Edad mínima" type="number" min={18} max={f.edadMax} className="campo" value={f.edadMin} onChange={(e) => cambiar("edadMin", Math.max(18, Number(e.target.value) || 18))} />
              <input aria-label="Edad máxima" type="number" min={f.edadMin} max={99} className="campo" value={f.edadMax} onChange={(e) => cambiar("edadMax", Number(e.target.value) || 60)} />
            </div>
          </fieldset>
          <div>
            <label htmlFor="nac" className="etiqueta">Nacionalidad</label>
            <select id="nac" className="campo" value={f.nacionalidad} onChange={(e) => cambiar("nacionalidad", e.target.value)}>
              <option value="">Todas</option>
              {nacionalidades.map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="est" className="etiqueta">Estatura mínima: {f.estaturaMin ? `${f.estaturaMin} cm` : "cualquiera"}</label>
            <input id="est" type="range" min={0} max={180} step={5} value={f.estaturaMin} onChange={(e) => cambiar("estaturaMin", Number(e.target.value))} className="w-full accent-champagne" />
          </div>
          <details className="group sm:col-span-full" open={clavesCaracteristicas.some((k) => f.atributos[k])}>
            <summary className="cursor-pointer list-none font-label text-sm text-marfil">
              Características físicas <span className="text-niebla group-open:hidden">+</span>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {clavesCaracteristicas.map((k) => (
                <div key={k}>
                  <label htmlFor={`f-${k}`} className="etiqueta">{caracteristicas[k].etiqueta}</label>
                  <select id={`f-${k}`} className="campo" value={f.atributos[k] ?? ""} onChange={(e) => cambiar("atributos", { ...f.atributos, [k]: e.target.value })}>
                    <option value="">Cualquiera</option>
                    {caracteristicas[k].opciones.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </details>
          <details className="group sm:col-span-full" open={f.servicios.length > 0}>
            <summary className="cursor-pointer list-none font-label text-sm text-marfil">
              Servicios {f.servicios.length > 0 && <span className="text-champagne">({f.servicios.length})</span>} <span className="text-niebla group-open:hidden">+</span>
            </summary>
            <div className="mt-3 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
              {servicios.map((x) => (
                <label key={x} className="flex min-h-9 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-champagne"
                    checked={f.servicios.includes(x)}
                    onChange={(e) => cambiar("servicios", e.target.checked ? [...f.servicios, x] : f.servicios.filter((y) => y !== x))}
                  />
                  {x}
                </label>
              ))}
            </div>
          </details>
          <div className="flex flex-col gap-3 sm:col-span-full sm:flex-row sm:justify-end">
            <button type="button" onClick={limpiar} className="boton-linea">Limpiar filtros</button>
            <button type="button" onClick={() => { setPanel(false); botonPanel.current?.focus(); }} className="boton">
              Ver {resultados.length} {resultados.length === 1 ? "perfil" : "perfiles"}
            </button>
          </div>
        </div>
      </div>

      <section aria-live="polite" className="mt-8">
        <p className="mb-4 text-sm text-niebla">
          {resultados.length} {resultados.length === 1 ? "perfil encontrado" : "perfiles encontrados"}
        </p>
        {resultados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-grafito p-12 text-center">
            <p className="font-display text-2xl">Sin resultados con estos filtros</p>
            <p className="mt-2 text-niebla">Prueba con otra ciudad o quita algunos filtros.</p>
            <button type="button" onClick={limpiar} className="boton mt-6">Limpiar filtros</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {resultados.map((p) => <TarjetaPerfil key={p.slug} perfil={p} compacta />)}
          </div>
        )}
      </section>
    </div>
  );
}
