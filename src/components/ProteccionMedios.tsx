"use client";

import { useEffect } from "react";

const hay = () => document.querySelector("[data-protegido]") !== null;
const dentro = (e: Event) => e.target instanceof Element && e.target.closest("[data-protegido]") !== null;

/**
 * Dificulta copiar fotos y videos: sin clic derecho, sin arrastrar, sin guardar ni imprimir, y se
 * difuminan al usar los atajos de captura o al salir de la ventana. Ningún sitio web puede bloquear
 * del todo una captura (menos en celulares). La marca de agua se dibuja encima al mostrarlos: el archivo no la trae.
 */
export default function ProteccionMedios() {
  useEffect(() => {
    const raiz = document.documentElement;
    const escritorio = window.matchMedia("(hover: hover) and (pointer: fine)");
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const ocultar = () => { clearTimeout(reloj); raiz.dataset.oculto = "1"; };
    const mostrar = () => { clearTimeout(reloj); delete raiz.dataset.oculto; };
    const ocultarUnMomento = () => { ocultar(); reloj = setTimeout(mostrar, 1500); };

    const impedir = (e: Event) => { if (dentro(e)) e.preventDefault(); };
    const tecla = (e: KeyboardEvent) => {
      if (!hay()) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === "s" || k === "p")) e.preventDefault();
      if (k === "printscreen") {
        ocultarUnMomento();
        // La tecla ya copió la pantalla: se reemplaza lo copiado.
        navigator.clipboard?.writeText("Contenido protegido").catch(() => {});
      }
      // Mac: ⌘⇧3/4/5. Windows: Win⇧S.
      if (e.metaKey && e.shiftKey) ocultarUnMomento();
    };
    const perderFoco = () => { if (escritorio.matches) ocultar(); };
    const visibilidad = () => (document.hidden ? ocultar() : mostrar());

    document.addEventListener("contextmenu", impedir);
    document.addEventListener("dragstart", impedir);
    window.addEventListener("keydown", tecla);
    window.addEventListener("keyup", tecla);
    window.addEventListener("blur", perderFoco);
    window.addEventListener("focus", mostrar);
    document.addEventListener("visibilitychange", visibilidad);
    return () => {
      mostrar();
      document.removeEventListener("contextmenu", impedir);
      document.removeEventListener("dragstart", impedir);
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("keyup", tecla);
      window.removeEventListener("blur", perderFoco);
      window.removeEventListener("focus", mostrar);
      document.removeEventListener("visibilitychange", visibilidad);
    };
  }, []);
  return null;
}
