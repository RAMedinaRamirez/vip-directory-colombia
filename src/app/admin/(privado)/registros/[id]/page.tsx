import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { calcularEdad } from "@/data/consentimientos";
import { db, type DatosPrivados } from "@/lib/servidor/almacen";
import { descifrarTexto } from "@/lib/servidor/cifrado";
import { saldoRecargado } from "@/lib/servidor/recargas";
import { exigirAdmin } from "@/lib/servidor/sesion";
import { aprobar, aprobarCambios, eliminar, quitarArchivo, rechazar, rechazarCambios, retirar } from "../../../acciones";
import FormAccion from "../../FormAccion";
import { filasPerfil } from "@/lib/filasPerfil";
import { formatoCOP } from "@/lib/slug";

const errores: Record<string, string> = {
  confirmar: "Marca las tres comprobaciones antes de aprobar.",
  menor: "La fecha de nacimiento indica menos de 18 años. No se puede aprobar.",
  documentos: "Faltan imágenes del documento o del rostro. No se puede aprobar.",
  confirmar_cambios: "Marca la comprobación antes de aprobar los cambios.",
  eliminar: "Escribe ELIMINAR para confirmar el borrado definitivo.",
};

const fecha = (iso: string) => new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "medium" });

function Fila({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-sm text-niebla">{k}</dt>
      <dd className="text-right text-sm">{v || "—"}</dd>
    </div>
  );
}

async function Detalle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; guardado?: string }> }) {
  await exigirAdmin();
  const { id } = await params;
  const { error, guardado } = await searchParams;
  const [r] = await db().buscar("registros", { id });
  if (!r) notFound();
  const privado: DatosPrivados = JSON.parse(descifrarTexto(r.privado_cifrado));
  const edad = calcularEdad(privado.nacimiento);
  const archivos = (await db().buscar("archivos", { registro_id: id })).filter((a) => a.subido).sort((a, b) => a.orden - b.orden);
  const docs = archivos.filter((a) => a.cifrado);
  const medios = archivos.filter((a) => !a.cifrado);
  const nuevos = medios.filter((a) => a.pendiente);
  const consentimientos = await db().buscar("consentimientos", { registro_id: id });
  const bitacora = await db().buscar("bitacora", { registro_id: id }, { campo: "creado", desc: true });
  const u = r.perfil;
  const saldo = u.creditos ?? 0;
  const recargado = saldo > 0 ? await saldoRecargado(id, saldo) : 0;

  return (
    <div className="pt-6">
      <Link href="/admin" className="font-label text-sm text-niebla hover:text-champagne">← Registros</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl">{u.artistico}</h1>
        <div className="flex flex-wrap items-center gap-3">
          {r.estado !== "borrador" && <Link href={`/admin/registros/${r.id}/editar`} className="boton-linea">Editar perfil</Link>}
          {r.estado === "aprobado" && <Link href={`/modelos/${r.slug}`} target="_blank" className="boton-linea">Ver publicado</Link>}
          <p className="rounded-full border border-grafito px-4 py-1.5 font-label text-sm text-champagne">Estado: {r.estado}</p>
        </div>
      </div>
      {guardado && <p role="status" className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">Perfil guardado.</p>}
      {r.motivo && <p className="mt-2 text-sm text-red-300">{r.motivo}</p>}
      {error && errores[error] && <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errores[error]}</p>}

      {r.perfil_pendiente && (() => {
        const antes = filasPerfil(r.perfil);
        const despues = filasPerfil(r.perfil_pendiente);
        const cambios = despues.filter(([, v], i) => antes[i]?.[1] !== v).map(([k, v]) => [k, antes.find((a) => a[0] === k)?.[1] ?? "", v]);
        return (
          <section className="mt-8 rounded-2xl border border-champagne/50 bg-champagne/5 p-5">
            <h2 className="font-display text-2xl">Cambios del perfil por revisar</h2>
            <p className="mt-1 text-sm text-niebla">Enviados {r.cambios_en ? fecha(r.cambios_en) : ""}. El perfil publicado no cambia hasta que los apruebes.</p>
            {nuevos.length > 0 && (
              <div className="mt-4">
                <p className="text-sm">Fotos y videos nuevos ({nuevos.length}). Si rechazas los cambios, se borran.</p>
                <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {nuevos.map((a) => (
                    <a key={a.id} href={`/api/admin/archivo/${a.id}`} target="_blank" rel="noopener" className="block">
                      {a.clase === "foto" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/admin/archivo/${a.id}?v=mini`} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-lg border border-champagne/60 object-cover" />
                      ) : (
                        <video src={`/api/admin/archivo/${a.id}`} preload="metadata" className="aspect-[3/4] w-full rounded-lg border border-champagne/60 bg-onix object-cover" />
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-niebla"><tr><th className="py-2 pr-4 font-normal">Campo</th><th className="py-2 pr-4 font-normal">Antes</th><th className="py-2 font-normal">Después</th></tr></thead>
                <tbody className="divide-y divide-grafito">
                  {cambios.length === 0 && <tr><td colSpan={3} className="py-2 text-niebla">{nuevos.length ? "Sin cambios de texto." : "Sin diferencias visibles."}</td></tr>}
                  {cambios.map(([k, a, d]) => (
                    <tr key={k}><td className="py-2 pr-4 text-niebla">{k}</td><td className="py-2 pr-4 line-through opacity-70">{a || "—"}</td><td className="py-2 text-champagne-claro">{d || "—"}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormAccion accion={aprobarCambios} className="space-y-3" boton="Aprobar y publicar cambios" claseBoton="boton w-full">
                <input type="hidden" name="id" value={r.id} />
                <label className="flex gap-3 text-sm"><input type="checkbox" name="confirmo_cambios" value="si" required className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" /> Los cambios{nuevos.length ? " y las fotos nuevas" : ""} cumplen las políticas (sin datos privados, sin menores, sin terceros ni contenido prohibido).</label>
              </FormAccion>
              <form action={rechazarCambios} className="space-y-3">
                <input type="hidden" name="id" value={r.id} />
                <input name="motivo" className="campo" placeholder="Motivo del rechazo" />
                <button type="submit" className="boton-linea w-full">Rechazar cambios</button>
              </form>
            </div>
          </section>
        );
      })()}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-red-400/30 bg-carbon p-5">
          <h2 className="font-label text-sm tracking-widest text-red-200 uppercase">Datos privados · nunca se publican</h2>
          <dl className="mt-3 divide-y divide-grafito">
            <Fila k="Nombre legal" v={`${privado.nombres} ${privado.apellidos}`} />
            <Fila k="Fecha de nacimiento" v={<>{privado.nacimiento} · <strong className={edad !== null && edad >= 18 ? "text-champagne" : "text-red-300"}>{edad} años</strong></>} />
            <Fila k="Documento" v={`${privado.tipoDoc} ${privado.numeroDoc}`} />
            <Fila k="País de nacimiento" v={privado.pais} />
            <Fila k="Residencia" v={`${privado.ciudad}, ${privado.departamento}`} />
            <Fila k="Teléfono" v={privado.telefono} />
            <Fila k="WhatsApp" v={privado.whatsapp} />
            <Fila k="Telegram" v={privado.telegram ? `@${privado.telegram}` : ""} />
            <Fila k="Correo (cuenta)" v={privado.correo} />
            <Fila k="Referida por" v={privado.referidoPor ? <a href={`/modelos/${privado.referidoPor}`} className="text-champagne hover:underline">{privado.referidoPor}</a> : ""} />
            <Fila k="Fundadora" v={r.perfil.fundadora ? `Sí${r.perfil.premiumHasta ? ` · Premium hasta ${r.perfil.premiumHasta.slice(0, 10)}` : ""}` : r.perfil.premiumHasta ? `No · Premium hasta ${r.perfil.premiumHasta.slice(0, 10)}` : "No"} />
            <Fila k="Registrado" v={`${fecha(r.creado)} · IP ${r.ip ?? "—"}`} />
          </dl>
          <h3 className="mt-6 font-label text-xs tracking-widest text-niebla uppercase">Documento y rostro</h3>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {docs.map((a) => (
              <a key={a.id} href={`/api/admin/archivo/${a.id}`} target="_blank" rel="noopener" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/admin/archivo/${a.id}`} alt={a.clase} className="aspect-[3/4] w-full rounded-lg border border-grafito object-cover" />
                <span className="mt-1 block text-center text-xs text-niebla">{a.clase.replace("_", " ")}</span>
              </a>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-grafito bg-carbon p-5">
          <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Perfil público</h2>
          <dl className="mt-3 divide-y divide-grafito">
            <Fila k="Dirección" v={`/modelos/${r.slug}`} />
            {edad !== null && Math.abs(u.edadPublica - edad) > 2 && <Fila k="Aviso" v="⚠ Edad pública distinta a la real" />}
            {filasPerfil(u).filter(([k]) => k !== "Descripción").map(([k, v]) => <Fila key={k} k={k} v={v} />)}
          </dl>
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap">{u.descripcion}</p>
        </section>
      </div>

      <section className="mt-8">
        <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Fotos y videos ({medios.length})</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {medios.map((a) => (
            <div key={a.id}>
              {a.clase === "foto" ? (
                <a href={`/api/admin/archivo/${a.id}`} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/admin/archivo/${a.id}?v=mini`} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-lg border border-grafito object-cover" />
                </a>
              ) : (
                <video src={`/api/admin/archivo/${a.id}`} controls preload="metadata" className="aspect-[3/4] w-full rounded-lg border border-grafito bg-onix object-cover" />
              )}
              <form action={quitarArchivo} className="mt-1 text-center">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="archivo" value={a.id} />
                <button type="submit" className="text-xs text-red-300 hover:underline">Quitar {a.clase === "foto" ? "foto" : "video"}</button>
              </form>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        {r.estado !== "aprobado" && (
          <FormAccion accion={aprobar} className="rounded-2xl border border-champagne/40 p-5" boton="Aprobar y publicar" claseBoton="boton mt-5 w-full" deshabilitado={edad === null || edad < 18}>
            <input type="hidden" name="id" value={r.id} />
            <h2 className="font-display text-2xl">Aprobar y publicar</h2>
            {[
              ["confirmo_edad", "Comprobé en el documento que la fecha de nacimiento coincide y la persona tiene 18 años o más."],
              ["confirmo_identidad", "El rostro de la foto con el documento coincide con el documento y con las fotos del perfil."],
              ["confirmo_contenido", "Las fotos, videos y textos cumplen las políticas (sin menores, sin terceros, sin datos privados)."],
            ].map(([n, t]) => (
              <label key={n} className="mt-3 flex gap-3 text-sm">
                <input type="checkbox" name={n} value="si" required className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" /> {t}
              </label>
            ))}
          </FormAccion>
        )}
        <div className="space-y-6">
          {r.estado !== "rechazado" && r.estado !== "aprobado" && (
            <form action={rechazar} className="rounded-2xl border border-grafito p-5">
              <input type="hidden" name="id" value={r.id} />
              <h2 className="font-display text-2xl">Rechazar</h2>
              <input name="motivo" className="campo mt-3" placeholder="Motivo (ej.: documento ilegible)" />
              <button type="submit" className="boton-linea mt-3 w-full">Rechazar</button>
            </form>
          )}
          {r.estado === "aprobado" && (
            <form action={retirar} className="rounded-2xl border border-grafito p-5">
              <input type="hidden" name="id" value={r.id} />
              <h2 className="font-display text-2xl">Despublicar</h2>
              <input name="motivo" className="campo mt-3" placeholder="Motivo" />
              <button type="submit" className="boton-linea mt-3 w-full">Quitar del directorio</button>
            </form>
          )}
          <form action={eliminar} className="rounded-2xl border border-red-400/40 p-5">
            <input type="hidden" name="id" value={r.id} />
            <h2 className="font-display text-2xl text-red-200">Eliminar definitivamente</h2>
            <p className="mt-1 text-xs text-niebla">Borra datos, documentos, fotos y videos. Úsalo cuando la persona pida la supresión de sus datos.</p>
            <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${saldo > 0 ? "border border-champagne/50 bg-champagne/10" : "bg-onix text-niebla"}`}>
              Saldo que le queda: <strong className="text-champagne">{formatoCOP(saldo)}</strong>
              {saldo > 0 && <> ({formatoCOP(recargado)} de recargas y {formatoCOP(saldo - recargado)} de regalo). Se pierde al eliminar: avísale antes y revisa si una recarga sigue en los 5 días hábiles de retracto.</>}
            </p>
            <input name="confirmar" className="campo mt-3" placeholder="Escribe ELIMINAR" />
            <button type="submit" className="mt-3 w-full rounded-full border border-red-400/60 px-5 py-3 font-label text-sm text-red-200 hover:bg-red-400/10">Eliminar todo</button>
          </form>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Consentimientos registrados</h2>
          <ul className="mt-3 divide-y divide-grafito text-sm">
            {consentimientos.map((c) => (
              <li key={c.id} className="py-2">
                {c.documento} <span className="text-niebla">({c.version})</span>
                <span className="block text-xs text-niebla">Servidor: {fecha(c.registrado_en)} · Navegador: {c.aceptado_cliente} · IP {c.ip}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-label text-sm tracking-widest text-champagne uppercase">Bitácora</h2>
          <ul className="mt-3 divide-y divide-grafito text-sm">
            {bitacora.map((b) => (
              <li key={b.id} className="py-2">{b.accion} <span className="text-niebla">{b.detalle}</span><span className="block text-xs text-niebla">{fecha(b.creado)}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

export default function PaginaRegistro(props: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; guardado?: string }> }) {
  return (
    <Suspense fallback={<p className="pt-10 text-niebla">Cargando…</p>}>
      <Detalle {...props} />
    </Suspense>
  );
}
