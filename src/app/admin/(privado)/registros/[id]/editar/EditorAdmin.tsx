"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CamposPerfil, { validarPerfil, type FormContactos, type FormPerfil } from "@/app/registro/CamposPerfil";
import { guardarPerfilAdmin } from "@/app/admin/acciones";

type Props = { id: string; inicial: FormPerfil; contactos: FormContactos; correo: string; ciudadRegistro: string };

export default function EditorAdmin({ id, inicial, contactos: c0, correo, ciudadRegistro }: Props) {
  const router = useRouter();
  const [publico, setPublico] = useState(inicial);
  const [contactos, setContactos] = useState(c0);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    // El administrador no necesita verificar el teléfono por SMS.
    const e = validarPerfil(publico, contactos, false, "");
    setError(e);
    if (e) return;
    setGuardando(true);
    const err = await guardarPerfilAdmin(id, { publico, contactos }).catch(() => "No se pudo conectar con el servidor.");
    setGuardando(false);
    if (err) return setError(err);
    router.push(`/admin/registros/${id}?guardado=1`);
    router.refresh();
  }

  return (
    <div className="mt-6 rounded-2xl border border-grafito bg-carbon/60 p-5 sm:p-8">
      <CamposPerfil
        publico={publico}
        setPublico={setPublico}
        contactos={contactos}
        setContacto={(k, v) => setContactos((s) => ({ ...s, [k]: v }))}
        correo={correo}
        smsExigido={false}
        telVerificado=""
        setTelVerificado={() => {}}
        ayudaCiudad={`Si la dejas vacía, se muestra ${ciudadRegistro}.`}
      />
      {error && <p role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      <div className="mt-8 flex justify-end gap-3 border-t border-grafito pt-6">
        <button type="button" className="boton-linea" onClick={() => router.push(`/admin/registros/${id}`)}>Cancelar</button>
        <button type="button" className="boton" disabled={guardando} onClick={() => void guardar()}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
      </div>
    </div>
  );
}
