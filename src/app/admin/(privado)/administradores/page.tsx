import { Suspense } from "react";
import { db } from "@/lib/servidor/almacen";
import { exigirAdmin, MIN_CLAVE_ADMIN } from "@/lib/servidor/sesion";
import { activarAdministrador, crearAdministrador, eliminarAdministrador, restablecerClaveAdministrador } from "../../acciones";
import FormEstado from "../FormEstado";

export const metadata = { title: "Administradores" };

const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" }) : "Nunca");

async function Lista() {
  const yo = await exigirAdmin();
  const admins = (await db().buscar("administradores", {}, { campo: "creado" }));
  return (
    <>
      <ul className="mt-6 divide-y divide-grafito rounded-2xl border border-grafito">
        {admins.map((a) => (
          <li key={a.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-xl">{a.usuario} {a.id === yo.id && <span className="ml-2 font-label text-xs text-champagne">(tú)</span>}</p>
                <p className="text-sm text-niebla">
                  {a.activo ? "Activo" : "Desactivado"} · Último ingreso: {fecha(a.ultimo_ingreso)}
                  {a.correo && a.recibe_avisos ? ` · Avisos a ${a.correo}` : " · Sin avisos"}
                  {a.debe_cambiar_clave && " · Debe cambiar la contraseña"}
                </p>
              </div>
              {a.id !== yo.id && (
                <div className="flex flex-wrap gap-2">
                  <form action={activarAdministrador}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="activo" value={a.activo ? "no" : "si"} />
                    <button type="submit" className="boton-linea">{a.activo ? "Desactivar" : "Activar"}</button>
                  </form>
                  <form action={eliminarAdministrador}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="rounded-full border border-red-400/60 px-5 py-3 font-label text-sm text-red-200 hover:bg-red-400/10">Eliminar</button>
                  </form>
                </div>
              )}
            </div>
            {a.id !== yo.id && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-niebla hover:text-champagne">Poner una contraseña temporal</summary>
                <FormEstado accion={restablecerClaveAdministrador} boton="Guardar contraseña temporal" className="mt-3 max-w-md">
                  <input type="hidden" name="id" value={a.id} />
                  <input name="clave" type="password" required minLength={MIN_CLAVE_ADMIN} autoComplete="new-password" placeholder={`Mínimo ${MIN_CLAVE_ADMIN} caracteres`} className="campo" />
                </FormEstado>
              </details>
            )}
          </li>
        ))}
      </ul>

      <section className="mt-8 max-w-xl rounded-2xl border border-grafito bg-carbon p-5">
        <h2 className="font-display text-2xl">Crear administrador</h2>
        <p className="mt-1 text-sm text-niebla">Comparte la contraseña en persona o por un medio seguro. Al entrar por primera vez deberá cambiarla.</p>
        <FormEstado accion={crearAdministrador} boton="Crear administrador" className="mt-4">
          <div>
            <label htmlFor="usuario" className="etiqueta">Usuario</label>
            <input id="usuario" name="usuario" required pattern="[A-Za-z0-9._\-]{3,40}" autoCapitalize="none" spellCheck={false} className="campo" />
          </div>
          <div>
            <label htmlFor="clave" className="etiqueta">Contraseña temporal (mínimo {MIN_CLAVE_ADMIN} caracteres)</label>
            <input id="clave" name="clave" type="password" required minLength={MIN_CLAVE_ADMIN} autoComplete="new-password" className="campo" />
          </div>
          <div>
            <label htmlFor="correo" className="etiqueta">Correo (opcional, para avisos)</label>
            <input id="correo" name="correo" type="email" className="campo" />
          </div>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" name="avisos" value="si" defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" />
            Recibe un correo cuando haya perfiles pendientes por aprobar.
          </label>
        </FormEstado>
      </section>
    </>
  );
}

export default function PaginaAdministradores() {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Administradores</h1>
      <p className="mt-2 text-sm text-niebla">Personas que pueden entrar al panel con su usuario y contraseña. Las contraseñas se guardan cifradas (nadie puede verlas).</p>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Lista />
      </Suspense>
    </section>
  );
}
