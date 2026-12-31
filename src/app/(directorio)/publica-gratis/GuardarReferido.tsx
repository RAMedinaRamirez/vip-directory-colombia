"use client";

import { useEffect } from "react";
import { guardarReferido } from "@/lib/referido";

/** Recuerda en este navegador el enlace de referido (?ref=slug) para usarlo al registrarse. */
export default function GuardarReferido() {
  useEffect(() => {
    guardarReferido(new URLSearchParams(window.location.search).get("ref"));
  }, []);
  return null;
}
