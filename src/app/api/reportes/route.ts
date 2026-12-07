import { ahora, db, nuevoId, registrarBitacora } from "@/lib/servidor/almacen";
import { ErrorUsuario } from "@/lib/servidor/registros";
import { json, responder } from "@/lib/servidor/respuesta";
import { ipCliente } from "@/lib/servidor/sesion";

const URGENTES = ["Posible persona menor de edad", "Fotos o videos publicados sin consentimiento", "Suplantación de identidad"];
const porIp = new Map<string, number[]>();

export async function POST(req: Request) {
  return responder(async () => {
    const c = await json(req);
    const ip = await ipCliente();
    const lista = (porIp.get(ip) ?? []).filter((t) => Date.now() - t < 3600_000);
    if (lista.length >= 10) throw new ErrorUsuario("Demasiados reportes. Intenta más tarde.");
    porIp.set(ip, [...lista, Date.now()]);
    const slug = String(c.slug ?? "").slice(0, 80);
    const motivo = String(c.motivo ?? "").slice(0, 80);
    if (!slug || !motivo) throw new ErrorUsuario("Elige un motivo.");
    const id = nuevoId();
    await db().insertar("reportes", [{ id, creado: ahora(), slug, motivo, detalle: String(c.detalle ?? "").slice(0, 1000), contacto: String(c.contacto ?? "").slice(0, 160), atendido: false, ip }]);
    // Reportes graves: el perfil se oculta de inmediato hasta que el administrador lo revise.
    if (URGENTES.includes(motivo)) {
      const [r] = await db().buscar("registros", { slug });
      if (r && r.estado === "aprobado") {
        await db().actualizar("registros", r.id, { estado: "pendiente", motivo: `Oculto por reporte: ${motivo}` });
        await registrarBitacora(r.id, "oculto_por_reporte", motivo);
      }
    }
    return { codigo: `R-${id.slice(0, 6).toUpperCase()}` };
  });
}
