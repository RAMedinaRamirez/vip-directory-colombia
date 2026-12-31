import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { normalizarContacto } from "@/data/catalogo";
import { db, type DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { exigirAdmin } from "@/lib/servidor/sesion";
import type { FormPerfil } from "@/app/(directorio)/registro/CamposPerfil";
import EditorAdmin from "./EditorAdmin";

export const metadata = { title: "Editar perfil" };

async function Editar({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const { id } = await params;
  const [r] = await db().buscar("registros", { id });
  if (!r || r.estado === "borrador") notFound();
  const privado = JSON.parse(descifrarTexto(r.privado_cifrado)) as DatosPrivados;
  const u = r.perfil;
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
  return (
    <>
      <Link href={`/admin/registros/${r.id}`} className="font-label text-sm text-niebla hover:text-champagne">← Volver al registro</Link>
      <h1 className="mt-3 font-display text-4xl">Editar perfil de {u.artistico}</h1>
      <p className="mt-2 text-sm text-niebla">
        Estado: <strong className="text-champagne">{r.estado}</strong>.{" "}
        {r.estado === "aprobado"
          ? "Los cambios que guardes se publican de inmediato, porque los estás revisando tú."
          : "Guardar no publica el perfil: sigue esperando tu aprobación en la página del registro."}
        {r.perfil_pendiente && " Ojo: la modelo tiene cambios propios por revisar; apruébalos o recházalos en la página del registro."}
      </p>
      <EditorAdmin
        id={r.id}
        inicial={inicial}
        contactos={{ telefono: privado.telefono, whatsapp: privado.whatsapp, telegram: privado.telegram ?? "" }}
        correo={privado.correo}
      />
    </>
  );
}

export default function PaginaEditar(props: { params: Promise<{ id: string }> }) {
  return (
    <div className="pt-6">
      <Suspense fallback={<p className="pt-10 text-niebla">Cargando…</p>}>
        <Editar {...props} />
      </Suspense>
    </div>
  );
}
