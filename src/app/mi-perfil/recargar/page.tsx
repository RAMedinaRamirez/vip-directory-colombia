import Link from "next/link";
import { redirect } from "next/navigation";
import { bancosOrigen, breB } from "@/data/pagos";
import { cuentaActual } from "@/lib/servidor/cuentas";
import { misRecargas, referenciaDe, RECARGA_MAXIMA, RECARGA_MINIMA } from "@/lib/servidor/recargas";
import { miRegistro } from "@/lib/servidor/registros";
import { formatoCOP } from "@/lib/slug";
import FormularioRecarga from "./FormularioRecarga";

export const metadata = { title: "Recargar cuenta", robots: { index: false } };

const fecha = (iso: string) => new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
const estados = {
  pendiente: { texto: "En revisión", clase: "bg-champagne/15 text-champagne" },
  confirmada: { texto: "Sumada a tu saldo", clase: "bg-emerald-500/15 text-emerald-300" },
  rechazada: { texto: "No confirmada", clase: "bg-red-400/15 text-red-200" },
} as const;

export default async function Recargar() {
  const cuenta = await cuentaActual();
  if (!cuenta) redirect("/ingresar");
  if (!cuenta.correo_verificado) redirect("/registro");
  const r = await miRegistro(cuenta.id);
  if (!r) redirect("/mi-perfil");
  const publicado = r.estado === "aprobado";
  const historial = publicado ? await misRecargas(r.id) : [];

  return (
    <div className="mx-auto max-w-2xl px-5 pt-10 pb-10">
      <Link href="/mi-perfil" className="font-label text-sm tracking-widest text-niebla uppercase hover:text-champagne">← Mi perfil</Link>
      <h1 className="mt-6 font-display text-4xl sm:text-5xl">Recargar cuenta</h1>
      <div className="mt-6 rounded-2xl border border-champagne/50 bg-gradient-to-b from-champagne/10 to-carbon p-5">
        <p className="font-label text-xs tracking-widest text-niebla uppercase">Saldo actual</p>
        <p className="mt-1 font-display text-4xl text-champagne">{formatoCOP(r.perfil.creditos ?? 0)}</p>
      </div>

      {publicado ? (
        <FormularioRecarga
          llave={breB.llave}
          titular={breB.titular}
          referencia={referenciaDe(r.id)}
          bancos={bancosOrigen}
          minimo={RECARGA_MINIMA}
          maximo={RECARGA_MAXIMA}
          horas={breB.horasConfirmacion}
        />
      ) : (
        <p className="mt-8 rounded-2xl border border-grafito bg-carbon p-6 text-niebla">Podrás recargar tu cuenta cuando tu perfil esté publicado.</p>
      )}

      {historial.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl">Tus recargas</h2>
          <ul className="mt-3 divide-y divide-grafito rounded-2xl border border-grafito">
            {historial.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <span className="font-label text-champagne">{formatoCOP(h.monto)}</span>
                <span className="text-niebla">{fecha(h.creado)}</span>
                <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs ${estados[h.estado].clase}`}>{estados[h.estado].texto}</span>
                {h.motivo && <span className="w-full text-xs text-niebla">{h.motivo}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-xs text-niebla">El saldo solo paga la publicidad de tu perfil: no se retira, no se transfiere y no es reembolsable, salvo el retracto de 5 días hábiles si no lo has usado.</p>
    </div>
  );
}
