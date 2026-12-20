import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { CREDITOS_REFERIDO } from "@/data/fundadoras";
import { cuentaActual } from "@/lib/servidor/cuentas";
import { vigente } from "@/lib/servidor/creditos";
import { referidasPremiadas } from "@/lib/servidor/fundadoras";
import { miRegistro } from "@/lib/servidor/registros";
import { formatoCOP } from "@/lib/slug";
import Cabecera from "./Cabecera";
import Creditos from "./Creditos";
import EnlaceReferido from "./EnlaceReferido";

export const metadata = { title: "Mi perfil", robots: { index: false } };

export default async function MiPerfil() {
  const cuenta = await cuentaActual();
  if (!cuenta) redirect("/ingresar");
  if (!cuenta.correo_verificado) redirect("/registro");
  const r = await miRegistro(cuenta.id);

  if (!r) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-4xl">Aún no tienes un perfil</h1>
        <p className="mt-4 text-niebla">Termina el registro para publicar tu perfil.</p>
        <Link href="/registro" className="boton mt-8 inline-flex">Continuar el registro</Link>
      </div>
    );
  }

  const u = r.perfil;
  const aprobado = r.estado === "aprobado";
  const h = await headers();
  const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "directoriovip.com"}`;
  const referidas = aprobado ? await referidasPremiadas(r.id) : 0;

  return (
    <div className="mx-auto max-w-4xl px-5 pt-8 pb-10">
      <Cabecera r={r} correo={cuenta.correo} activa="cuenta" />

      {aprobado ? (
        <>
          <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-3xl">Aumenta tus visitas</h2>
            {u.fundadora && <span className="font-label text-xs tracking-widest text-champagne uppercase">◆ Fundadora</span>}
          </div>
          <p className="mt-1 text-sm text-niebla">Elige dónde quieres aparecer y por cuánto tiempo. Se paga con tu saldo y se activa al instante.</p>
          <div className="mt-4">
            <Creditos
              saldo={u.creditos ?? 0}
              vigencias={{ portada: vigente(u.portadaHasta), estado: vigente(u.estadoHasta), premium: vigente(u.premiumHasta), vip: vigente(u.vipHasta) }}
            />
          </div>

          <div className="mt-6 rounded-xl border border-grafito bg-carbon p-4">
            <p className="text-sm">
              <span className="font-label text-xs tracking-widest text-champagne uppercase">Invita y gana · </span>
              <span className="text-niebla">
                {formatoCOP(CREDITOS_REFERIDO)} por cada persona verificada que llegue con tu enlace. Solo para mayores de edad que ya se anuncian. Referidas: {referidas}
              </span>
            </p>
            <EnlaceReferido enlace={`${origen}/publica-gratis?ref=${r.slug}`} compacto />
          </div>
        </>
      ) : (
        <div className="mt-6 rounded-2xl border border-grafito bg-carbon p-6">
          <p className="text-niebla">
            Cuando tu perfil esté publicado, aquí verás tu saldo y podrás comprar más visibilidad: portada, estados, Premium y VIP.
          </p>
          <Link href="/mi-perfil/editar" className="boton-linea mt-4">Editar perfil</Link>
        </div>
      )}
    </div>
  );
}
