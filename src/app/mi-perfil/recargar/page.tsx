import Link from "next/link";
import { redirect } from "next/navigation";
import { breB } from "@/data/pagos";
import { cuentaActual } from "@/lib/servidor/cuentas";
import { miRegistro } from "@/lib/servidor/registros";
import { formatoCOP } from "@/lib/slug";

export const metadata = { title: "Recargar cuenta", robots: { index: false } };

const montos = [50_000, 100_000, 200_000, 500_000];

export default async function Recargar() {
  const cuenta = await cuentaActual();
  if (!cuenta) redirect("/ingresar");
  if (!cuenta.correo_verificado) redirect("/registro");
  const r = await miRegistro(cuenta.id);
  if (!r) redirect("/mi-perfil");
  const pagosActivos = process.env.PAGOS_ACTIVOS === "1";

  return (
    <div className="mx-auto max-w-2xl px-5 pt-10 pb-10">
      <Link href="/mi-perfil" className="font-label text-sm tracking-widest text-niebla uppercase hover:text-champagne">← Mi perfil</Link>
      <h1 className="mt-6 font-display text-4xl sm:text-5xl">Recargar cuenta</h1>
      <div className="mt-6 rounded-2xl border border-champagne/50 bg-gradient-to-b from-champagne/10 to-carbon p-5">
        <p className="font-label text-xs tracking-widest text-niebla uppercase">Saldo actual</p>
        <p className="mt-1 font-display text-4xl text-champagne">{formatoCOP(r.perfil.creditos ?? 0)}</p>
      </div>

      <h2 className="mt-8 font-display text-2xl">Valores de recarga</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {montos.map((m) => (
          <div key={m} className="rounded-xl border border-grafito bg-carbon px-4 py-4 text-center font-display text-xl text-champagne-claro">{formatoCOP(m)}</div>
        ))}
      </div>

      {pagosActivos ? (
        <section className="mt-8 rounded-2xl border border-grafito bg-carbon p-6">
          <h2 className="font-display text-2xl">Cómo recargar con Bre-B</h2>
          <ol className="mt-4 space-y-2 text-niebla">
            <li>1. Desde la app de tu banco o billetera, envía el valor con la llave Bre-B <strong className="text-marfil">{breB.llave}</strong>.</li>
            <li>2. Verifica que el titular sea <strong className="text-marfil">{breB.titular}</strong>.</li>
            <li>3. En el mensaje escribe tu nombre artístico: <strong className="text-marfil">{r.perfil.artistico}</strong>.</li>
            <li>4. Envía el comprobante desde <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>. Cargamos el saldo en menos de {breB.horasConfirmacion} horas.</li>
          </ol>
        </section>
      ) : (
        <p className="mt-8 rounded-2xl border border-grafito bg-carbon p-6 text-niebla">
          Las recargas por transferencia Bre-B se activan muy pronto. Mientras tanto, usa el saldo que ya tienes o escríbenos desde{" "}
          <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.
        </p>
      )}
      <p className="mt-4 text-xs text-niebla">El saldo solo paga la publicidad de tu perfil: no se retira ni se transfiere.</p>
    </div>
  );
}
