"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CamposPerfil, { validarPerfil, type FormContactos, type FormPerfil } from "@/app/registro/CamposPerfil";
import { api } from "@/app/registro/subida";

type Props = {
  inicial: FormPerfil;
  contactos: FormContactos;
  correo: string;
  smsExigido: boolean;
  telVerificadoInicial: string;
  ciudadRegistro: string;
  aprobado: boolean;
};

export default function EditorPerfil({ inicial, contactos: c0, correo, smsExigido, telVerificadoInicial, ciudadRegistro, aprobado }: Props) {
  const router = useRouter();
  const [publico, setPublico] = useState(inicial);
  const [contactos, setContactos] = useState(c0);
  const [telVerificado, setTelVerificado] = useState(telVerificadoInicial);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setOk("");
    const e = validarPerfil(publico, contactos, smsExigido, telVerificado);
    setError(e);
    if (e) return;
    setGuardando(true);
    try {
      await api("/api/cuenta/perfil", { publico, contactos });
      setOk(aprobado ? "Cambios enviados. Los publicaremos cuando nuestro equipo los revise." : "Perfil actualizado y enviado a revisión.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-grafito bg-carbon/60 p-5 sm:p-8">
      <CamposPerfil
        publico={publico}
        setPublico={setPublico}
        contactos={contactos}
        setContacto={(k, v) => setContactos((s) => ({ ...s, [k]: v }))}
        correo={correo}
        smsExigido={smsExigido}
        telVerificado={telVerificado}
        setTelVerificado={setTelVerificado}
        ayudaCiudad={`Si la dejas vacía, se muestra ${ciudadRegistro}.`}
      />
      {error && <p role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      {ok && <p role="status" className="mt-6 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{ok}</p>}
      <div className="mt-8 flex justify-end border-t border-grafito pt-6">
        <button type="button" className="boton" disabled={guardando} onClick={() => void guardar()}>
          {guardando ? "Enviando…" : aprobado ? "Enviar cambios a revisión" : "Guardar y enviar a revisión"}
        </button>
      </div>
    </div>
  );
}
