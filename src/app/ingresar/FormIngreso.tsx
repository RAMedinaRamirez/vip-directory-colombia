"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/app/registro/subida";
import { avisarSesion } from "@/lib/useSesion";

export default function FormIngreso() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const r = await api<{ correoVerificado?: boolean; admin?: boolean; destino?: string }>("/api/cuenta/ingresar", { correo, clave });
      avisarSesion();
      router.push(r.admin && r.destino ? r.destino : r.correoVerificado ? "/mi-perfil" : "/registro");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ingresar.");
      setCargando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mx-auto mt-8 max-w-sm space-y-5 rounded-2xl border border-grafito bg-carbon/60 p-6">
      <div>
        <label htmlFor="in-correo" className="etiqueta">Correo electrónico o usuario</label>
        <input id="in-correo" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required className="campo" value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </div>
      <div>
        <label htmlFor="in-clave" className="etiqueta">Contraseña</label>
        <input id="in-clave" type="password" autoComplete="current-password" required className="campo" value={clave} onChange={(e) => setClave(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      <button type="submit" className="boton w-full" disabled={cargando}>{cargando ? "Ingresando…" : "Ingresar"}</button>
      <p className="text-center text-sm text-niebla">¿No tienes cuenta? <Link href="/registro" className="text-champagne hover:underline">Publica tu perfil</Link></p>
    </form>
  );
}
