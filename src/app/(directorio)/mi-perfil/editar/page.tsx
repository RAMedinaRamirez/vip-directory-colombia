import Link from "next/link";
import { redirect } from "next/navigation";
import { normalizarContacto } from "@/data/catalogo";
import type { DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { cuentaActual, huellaTelefono } from "@/lib/servidor/cuentas";
import { smsExigido } from "@/lib/servidor/mensajes";
import { miRegistro } from "@/lib/servidor/registros";
import { normalizarTelefono } from "@/lib/telefono";
import type { FormPerfil } from "@/app/(directorio)/registro/CamposPerfil";
import Cabecera from "../Cabecera";
import EditorPerfil from "../EditorPerfil";
import PreferenciaResenas from "../PreferenciaResenas";
import FotosPerfil from "../FotosPerfil";
import { misMedios } from "@/lib/servidor/fotosPerfil";

export const metadata = { title: "Editar perfil", robots: { index: false } };

export default async function EditarPerfil() {
  const cuenta = await cuentaActual();
  if (!cuenta) redirect("/ingresar");
  if (!cuenta.correo_verificado) redirect("/registro");
  const r = await miRegistro(cuenta.id);
  if (!r) redirect("/mi-perfil");

  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  const u = r.perfil_pendiente ?? r.perfil;
  const inicial: FormPerfil = {
    categoria: u.categoria ?? "",
    artistico: u.artistico,
    edadPublica: String(u.edadPublica || ""),
    pais: "Colombia",
    departamento: u.departamento || privado.departamento,
    ciudad: u.ciudad || privado.ciudad,
    nacionalidad: u.nacionalidad,
    estatura: u.estatura ? (u.estatura / 100).toFixed(2).replace(".", ",") : "",
    peso: u.peso ? String(u.peso) : "",
    descripcion: u.descripcion,
    atributos: { ...(u.cabello ? { colorCabello: u.cabello } : {}), ...(u.ojos ? { ojos: u.ojos } : {}), ...u.atributos },
    medidas: { tallaPantalon: u.medidas?.tallaPantalon ?? "", tallaBrasier: u.medidas?.tallaBrasier ?? "" },
    servicios: u.servicios ?? [],
    contacto: normalizarContacto(u.contacto),
  };
  const medios = await misMedios(r);
  const telVerificado = cuenta.telefono_huella && cuenta.telefono_huella === huellaTelefono(privado.telefono) ? normalizarTelefono(privado.telefono) : "";

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-10">
      <Cabecera r={r} correo={cuenta.correo} activa="editar" />

      <p className="mt-6 text-sm text-niebla">
        Aquí editas tu perfil público y tus fotos y videos. Cada cambio lo revisa nuestro equipo antes de publicarse. Para cambiar tus datos personales o documentos,
        escríbenos desde <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.
      </p>

      {r.estado !== "retirado" && (
        <div id="fotos" className="scroll-mt-24">
          <FotosPerfil inicial={medios} aprobado={r.estado === "aprobado"} />
        </div>
      )}

      {r.estado !== "retirado" && (
        <EditorPerfil
          inicial={inicial}
          contactos={{ telefono: privado.telefono, whatsapp: privado.whatsapp, telegram: privado.telegram ?? "" }}
          correo={cuenta.correo}
          smsExigido={smsExigido()}
          telVerificadoInicial={telVerificado}
          aprobado={r.estado === "aprobado"}
        />
      )}
      {r.estado !== "retirado" && <PreferenciaResenas inicial={r.acepta_resenas !== false} />}
    </div>
  );
}
