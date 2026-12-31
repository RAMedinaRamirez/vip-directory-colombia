"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import TarjetaPerfil from "@/components/TarjetaPerfil";
import { ordenar, perfiles as ejemplos, valoresUnicos, type Orden, type Perfil } from "@/data/perfiles";
import { coincideTexto } from "@/lib/busquedaTexto";
import { caracteristicas, categorias, clavesCaracteristicas, servicios, type ClaveCaracteristica } from "@/data/catalogo";

interface Filtros {
  texto: string;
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

const ordenes: Array<[Orden, string]> = [
  ["destacados", "Destacados"],
  ["recientes", "Más recientes"],
  ["verificados", "Verificados"],
  ["premium", "Premium"],
];

export default function Directorio({ ciudadFija, perfiles = ejemplos, conTexto = false }: {
  ciudadFija?: { nombre: string; departamento: string };
  perfiles?: Perfil[];
  /** Muestra la caja para buscar por palabras. */
  conTexto?: boolean;
}) {
  const nacionalidades = useMemo(() => valoresUnicos(perfiles, "nacionalidad"), [perfiles]);
  const sp = useSearchParams();
  const router = useRouter();
  const [panel, setPanel] = useState(false);
  const [f, setF] = useState<Filtros>({
    texto: conTexto ? (sp.get("q") ?? "") : "",
    departamento: ciudadFija?.departamento ?? sp.get("departamento") ?? "",
    ciudad: ciudadFija?.nombre ?? sp.get("ciudad") ?? "",
    edadMin: 18,
    edadMax: 60,
    nacionalidad: "",
    estaturaMin: 0,
    categoria: (categorias as readonly string[]).includes(sp.get("categoria") ?? "") ? sp.get("categoria")! : "",
    atributos: {},
    servicios: [],
    verificadas: sp.get("verificadas") === "1",
    premium: false,
    conFotos: false,
    conVideos: false,
    orden: (sp.get("orden") as Orden) || "destacados",
  });

  function cambiar<K extends keyof Filtros>(k: K, v: Filtros[K]) {
    setF((prev) => ({ ...prev, [k]: v }));
  }

  const resultados = useMemo(() => {
    const lista = perfiles.filter(
      (p) =>
        p.edad >= 18 &&
        coincideTexto(p, f.texto) &&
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
      texto: "",
      departamento: ciudadFija?.departamento ?? "",
      ciudad: ciudadFija?.nombre ?? "",
      edadMin: 18, edadMax: 60, nacionalidad: "", estaturaMin: 0, categoria: "", atributos: {}, servicios: [],
      verificadas: false, premium: false, conFotos: false, conVideos: false, orden: "destacados",
    });
    if (!ciudadFija) router.replace("/buscar");
  }

  const rapidos: Array<[keyof Filtros, string]> = [
    ["verificadas", "Verificadas"],
    ["premium", "Premium y VIP"],
    ["conVideos", "Con videos"],
    ["conFotos", "Con fotos"],
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">
            {ciudadFija ? ciudadFija.departamento : "Directorio"}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">
            {ciudadFija ? `Perfiles en ${ciudadFija.nombre}` : f.ciudad ? `Perfiles en ${f.ciudad}` : "Todos los perfiles"}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="orden" className="font-label text-sm whitespace-nowrap text-niebla">Ordenar por</label>
          <select id="orden" className="campo w-auto py-2.5" value={f.orden} onChange={(e) => cambiar("orden", e.target.value as Orden)}>
            {ordenes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
      </div>

      {conTexto && (
        <div className="mt-6">
          <label htmlFor="texto" className="sr-only">Buscar por palabras</label>
          <input
            id="texto"
            type="search"
            autoComplete="off"
            className="campo"
            placeholder="Busca por nombre, nacionalidad, cabello, ojos…"
            value={f.texto}
            onChange={(e) => cambiar("texto", e.target.value)}
          />
        </div>
      )}

      {/* Categorías */}
      <nav aria-label="Categorías" className="mt-6 -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {["", ...categorias].map((c) => {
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

      {/* Filtros rápidos */}
      <div className="mt-4 flex flex-wrap gap-2">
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
        <button type="button" onClick={() => setPanel(!panel)} className="min-h-10 rounded-full border border-grafito px-4 font-label text-sm text-champagne lg:hidden" aria-expanded={panel}>
          {panel ? "Ocultar filtros" : "Más filtros"}
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className={`${panel ? "block" : "hidden"} h-fit space-y-5 rounded-2xl border border-grafito bg-carbon p-5 lg:sticky lg:top-24 lg:block`}>
          <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Filtros avanzados</h2>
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
          <details className="group" open={clavesCaracteristicas.some((k) => f.atributos[k])}>
            <summary className="cursor-pointer list-none font-label text-sm text-marfil">
              Características físicas <span className="text-niebla group-open:hidden">+</span>
            </summary>
            <div className="mt-3 space-y-3">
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
          <details className="group" open={f.servicios.length > 0}>
            <summary className="cursor-pointer list-none font-label text-sm text-marfil">
              Servicios {f.servicios.length > 0 && <span className="text-champagne">({f.servicios.length})</span>} <span className="text-niebla group-open:hidden">+</span>
            </summary>
            <div className="mt-3 space-y-1">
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
          <button type="button" onClick={limpiar} className="boton-linea w-full">Limpiar filtros</button>
        </aside>

        <section aria-live="polite">
          <p className="mb-4 text-sm text-niebla">
            {resultados.length} {resultados.length === 1 ? "perfil encontrado" : "perfiles encontrados"}
          </p>
          {resultados.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-grafito p-12 text-center">
              <p className="font-display text-2xl">Sin resultados con estos filtros</p>
              <p className="mt-2 text-niebla">{ciudadFija ? "Prueba con otras palabras o quita algunos filtros." : "Prueba con otra ciudad o quita algunos filtros."}</p>
              <button type="button" onClick={limpiar} className="boton mt-6">Limpiar filtros</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
              {resultados.map((p) => <TarjetaPerfil key={p.slug} perfil={p} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
