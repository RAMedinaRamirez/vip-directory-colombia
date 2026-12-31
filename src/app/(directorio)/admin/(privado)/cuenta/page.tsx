import { Suspense } from "react";
import { empresa } from "@/data/empresa";
import { exigirAdmin, MIN_CLAVE_ADMIN } from "@/lib/servidor/sesion";
import { cambiarMiClave, guardarMisAvisos } from "../../acciones";
import FormEstado from "../FormEstado";

export const metadata = { title: "Mi cuenta de administrador" };

async function Cuenta({ searchParams }: { searchParams: Promise<{ listo?: string }> }) {
  const admin = await exigirAdmin({ permitirCambioPendiente: true });
  const { listo } = await searchParams;
  return (
    <>
      <p className="mt-2 text-sm text-niebla">Usuario: <strong className="text-marfil">{admin.usuario}</strong></p>
      {admin.debe_cambiar_clave && (
        <p role="alert" className="mt-6 rounded-lg border border-champagne/50 bg-champagne/10 px-4 py-3 text-sm">
          Antes de continuar, crea tu propia contraseña. La que usaste para entrar es temporal.
        </p>
      )}
      {listo && <p role="status" className="mt-6 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">Listo: tu contraseña quedó guardada. Ya puedes usar el panel.</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-grafito bg-carbon p-5">
          <h2 className="font-display text-2xl">Cambiar contraseña</h2>
          <FormEstado accion={cambiarMiClave} boton="Guardar contraseña" className="mt-4">
            <div>
              <label htmlFor="actual" className="etiqueta">Contraseña actual</label>
              <input id="actual" name="actual" type="password" required autoComplete="current-password" className="campo" />
            </div>
            <div>
              <label htmlFor="nueva" className="etiqueta">Contraseña nueva (mínimo {MIN_CLAVE_ADMIN} caracteres)</label>
              <input id="nueva" name="nueva" type="password" required minLength={MIN_CLAVE_ADMIN} autoComplete="new-password" className="campo" />
            </div>
            <div>
              <label htmlFor="repetir" className="etiqueta">Repite la contraseña nueva</label>
              <input id="repetir" name="repetir" type="password" required minLength={MIN_CLAVE_ADMIN} autoComplete="new-password" className="campo" />
            </div>
          </FormEstado>
        </section>

        {!admin.debe_cambiar_clave && (
          <section className="rounded-2xl border border-grafito bg-carbon p-5">
            <h2 className="font-display text-2xl">Avisos por correo</h2>
            <p className="mt-1 text-sm text-niebla">
              Cuando llegue una solicitud nueva o una modelo envíe cambios, te escribimos para que la revises. El correo no incluye datos de la persona.
              Si ningún administrador tiene correo, los avisos van a {empresa.correo}.
            </p>
            <FormEstado accion={guardarMisAvisos} boton="Guardar avisos" className="mt-4">
              <div>
                <label htmlFor="correo" className="etiqueta">Correo para avisos</label>
                <input id="correo" name="correo" type="email" defaultValue={admin.correo ?? ""} placeholder={empresa.correo} className="campo" />
              </div>
              <label className="flex gap-3 text-sm">
                <input type="checkbox" name="avisos" value="si" defaultChecked={admin.recibe_avisos} className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" />
                Quiero recibir un correo cuando haya perfiles pendientes por aprobar.
              </label>
            </FormEstado>
          </section>
        )}
      </div>
    </>
  );
}

export default function PaginaCuenta(props: { searchParams: Promise<{ listo?: string }> }) {
  return (
    <section className="pt-6">
      <h1 className="font-display text-4xl">Mi cuenta</h1>
      <Suspense fallback={<p className="mt-10 text-niebla">Cargando…</p>}>
        <Cuenta {...props} />
      </Suspense>
    </section>
  );
}
