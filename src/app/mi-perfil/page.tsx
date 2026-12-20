import Link from "next/link";
import { redirect } from "next/navigation";
import { normalizarContacto } from "@/data/catalogo";
import type { DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { cuentaActual, huellaTelefono } from "@/lib/servidor/cuentas";
import { smsExigido } from "@/lib/servidor/mensajes";
import { miRegistro } from "@/lib/servidor/registros";
import { normalizarTelefono } from "@/lib/telefono";
import type { FormPerfil } from "@/app/registro/CamposPerfil";
import EditorPerfil from "./EditorPerfil";
import EnlaceReferido from "./EnlaceReferido";
import { vigente } from "@/lib/servidor/creditos";
import { premiumVigente, referidasPremiadas } from "@/lib/servidor/fundadoras";
import { headers } from "next/headers";
import { CREDITOS_REFERIDO } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";

export const metadata = { title: "Mi perfil", robots: { index: false } };

const estados: Record<string, { t: string; d: string }> = {
  pendiente: { t: "En revisión", d: "Nuestro equipo está revisando tu identidad y tu perfil. Te avisaremos por correo." },
  aprobado: { t: "Publicado", d: "Tu perfil está visible en el directorio." },
  rechazado: { t: "Necesita cambios", d: "Corrige lo indicado y guarda: tu perfil volverá a revisión." },
  retirado: { t: "Retirado", d: "Tu perfil no está visible. Escríbenos desde Ayuda si tienes preguntas." },
};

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

  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  const u = r.perfil_pendiente ?? r.perfil;
  const inicial: FormPerfil = {
    categoria: u.categoria ?? "",
    artistico: u.artistico,
    edadPublica: String(u.edadPublica || ""),
    ciudad: u.ciudad === privado.ciudad ? "" : u.ciudad,
    nacionalidad: u.nacionalidad,
    estatura: u.estatura ? (u.estatura / 100).toFixed(2).replace(".", ",") : "",
    peso: u.peso ? String(u.peso) : "",
    descripcion: u.descripcion,
    atributos: { ...(u.cabello ? { colorCabello: u.cabello } : {}), ...(u.ojos ? { ojos: u.ojos } : {}), ...u.atributos },
    medidas: { tallaPantalon: u.medidas?.tallaPantalon ?? "", tallaBrasier: u.medidas?.tallaBrasier ?? "" },
    servicios: u.servicios ?? [],
    contacto: normalizarContacto(u.contacto),
  };
  const telVerificado = cuenta.telefono_huella && cuenta.telefono_huella === huellaTelefono(privado.telefono) ? normalizarTelefono(privado.telefono) : "";
  const e = estados[r.estado] ?? estados.pendiente;
  const premiumHasta = premiumVigente(r.perfil);
  const activos = [
    vigente(r.perfil.vipHasta) && "VIP",
    vigente(r.perfil.premiumHasta) && "Premium",
    vigente(r.perfil.portadaHasta) && "Portada",
    vigente(r.perfil.estadoHasta) && "Estado",
  ].filter(Boolean) as string[];
  const h = await headers();
  const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "directoriovip.com"}`;
  const referidas = r.estado === "aprobado" ? await referidasPremiadas(r.id) : 0;
  const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Mi cuenta · {cuenta.correo}</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">Mi perfil</h1>
        </div>
        <div className="flex gap-3">
          {r.estado === "aprobado" && <Link href={`/modelos/${r.slug}`} className="boton-linea">Ver perfil publicado</Link>}
          <form action="/mi-perfil/salir" method="post">
            <button className="boton-linea">Salir</button>
          </form>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-grafito bg-carbon p-5">
        <p className="font-label text-xs tracking-widest text-niebla uppercase">Estado</p>
        <p className="mt-1 font-display text-2xl text-champagne-claro">{e.t}</p>
        <p className="mt-1 text-sm text-niebla">{e.d}</p>
        {r.estado === "rechazado" && r.motivo && <p className="mt-3 rounded-lg bg-onix px-4 py-3 text-sm">Motivo: {r.motivo}</p>}
        {r.perfil_pendiente && <p className="mt-3 rounded-lg border border-champagne/30 bg-champagne/5 px-4 py-3 text-sm">Tienes cambios esperando revisión. Mientras tanto se sigue mostrando la versión aprobada.</p>}
      </div>

      {r.estado === "aprobado" && (
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-champagne/50 bg-gradient-to-br from-champagne/15 via-carbon to-carbon p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-label text-xs tracking-widest text-niebla uppercase">Tus créditos</p>
            <p className="font-display text-4xl text-champagne">{formatoCOP(r.perfil.creditos ?? 0)}</p>
            {activos.length > 0 && <p className="mt-1 text-xs text-champagne-claro">Activo: {activos.join(" · ")}</p>}
          </div>
          <Link
            href="/mi-perfil/visibilidad"
            className="brillo inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-oro via-champagne to-champagne-claro px-6 py-3 text-onix shadow-[0_0_28px_rgba(203,182,138,.35)] transition hover:brightness-110"
          >
            <span className="leading-tight">
              <span className="block font-label text-[11px] tracking-widest uppercase opacity-80">Sé más visible</span>
              <span className="block font-display text-xl">Aumenta tus visitas</span>
            </span>
            <span aria-hidden="true" className="text-2xl">→</span>
          </Link>
        </div>
      )}

      {r.estado === "aprobado" && (
        <div className="mt-4 rounded-2xl border border-champagne/30 bg-carbon p-5">
          {(r.perfil.fundadora || premiumHasta) && (
            <p className="mb-4 text-sm">
              {r.perfil.fundadora && <span className="mr-2 font-label tracking-widest text-champagne uppercase">Fundadora</span>}
              {premiumHasta ? <>Tienes Premium hasta el <strong className="text-champagne-claro">{fecha(premiumHasta)}</strong>.</> : null}
            </p>
          )}
          <p className="font-label text-xs tracking-widest text-niebla uppercase">Tu enlace de referido</p>
          <p className="mt-1 text-sm text-niebla">
            Por cada persona que se registre con tu enlace y sea verificada, sumas {formatoCOP(CREDITOS_REFERIDO)} en créditos.
            Compártelo solo con personas mayores de edad que ya se anuncian por su cuenta.
          </p>
          <EnlaceReferido enlace={`${origen}/publica-gratis?ref=${r.slug}`} />
          <p className="mt-2 text-xs text-niebla">Referidas verificadas: {referidas}</p>
        </div>
      )}

      <p className="mt-6 text-sm text-niebla">
        Aquí solo puedes editar tu perfil público. Cada cambio lo revisa nuestro equipo antes de publicarse. Para cambiar tus datos personales, fotos o
        documentos, escríbenos desde <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.
      </p>

      {r.estado !== "retirado" && (
        <EditorPerfil
          inicial={inicial}
          contactos={{ telefono: privado.telefono, whatsapp: privado.whatsapp, telegram: privado.telegram ?? "" }}
          correo={cuenta.correo}
          smsExigido={smsExigido()}
          telVerificadoInicial={telVerificado}
          ciudadRegistro={privado.ciudad}
          aprobado={r.estado === "aprobado"}
        />
      )}
    </div>
  );
}
