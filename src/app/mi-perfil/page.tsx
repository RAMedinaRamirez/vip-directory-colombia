import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import ComparacionPlanes from "@/components/ComparacionPlanes";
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
              lateral={
                <div className="flex flex-col rounded-2xl border border-champagne/30 bg-carbon p-5">
                  <p className="font-label text-xs tracking-widest text-champagne uppercase">Recuerda: invita y recibe saldo</p>
                  <p className="mt-1 font-display text-2xl leading-tight">
                    {formatoCOP(CREDITOS_REFERIDO)} por cada persona verificada
                  </p>
                  <p className="mt-1 text-sm text-niebla">
                    Comparte tu enlace con modelos mayores de edad que ya se anuncian. Cuando las aprobemos, el saldo se suma a tu cuenta.
                  </p>
                  <div className="mt-auto">
                    <EnlaceReferido enlace={`${origen}/publica-gratis?ref=${r.slug}`} compacto />
                    <p className="mt-2 text-xs text-niebla">Referidas aprobadas: {referidas}</p>
                  </div>
                </div>
              }
            />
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
      <ComparacionPlanes className="mt-12" />
    </div>
  );
}
