import Link from "next/link";
import { redirect } from "next/navigation";
import { cuentaActual } from "@/lib/servidor/cuentas";
import { vigente } from "@/lib/servidor/creditos";
import { miRegistro } from "@/lib/servidor/registros";
import Creditos from "../Creditos";

export const metadata = { title: "Aumenta tus visitas", robots: { index: false } };

export default async function Visibilidad() {
  const cuenta = await cuentaActual();
  if (!cuenta) redirect("/ingresar");
  if (!cuenta.correo_verificado) redirect("/registro");
  const r = await miRegistro(cuenta.id);
  if (!r) redirect("/mi-perfil");
  const u = r.perfil;

  return (
    <div className="mx-auto max-w-4xl px-5 pt-10 pb-10">
      <Link href="/mi-perfil" className="font-label text-sm tracking-widest text-niebla uppercase hover:text-champagne">← Mi perfil</Link>
      <p className="mt-6 font-label text-sm tracking-[.3em] text-champagne uppercase">Sé más visible</p>
      <h1 className="mt-2 font-display text-4xl text-balance sm:text-5xl">Aumenta tus visitas</h1>
      <p className="mt-3 max-w-2xl text-niebla">Elige dónde quieres aparecer y por cuánto tiempo. Se paga con tus créditos y se activa al instante.</p>
      {r.estado === "aprobado" ? (
        <div className="mt-8">
          <Creditos
            saldo={u.creditos ?? 0}
            vigencias={{ portada: vigente(u.portadaHasta), estado: vigente(u.estadoHasta), premium: vigente(u.premiumHasta), vip: vigente(u.vipHasta) }}
          />
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-grafito bg-carbon p-6 text-niebla">
          Podrás usar tus créditos cuando tu perfil esté publicado. Te avisaremos por correo cuando lo aprobemos.
        </p>
      )}
    </div>
  );
}
