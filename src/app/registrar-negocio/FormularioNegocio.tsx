"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SelectorUbicacion from "@/components/SelectorUbicacion";
import TarjetaTienda from "@/components/TarjetaTienda";
import TarjetaClub from "@/components/TarjetaClub";
import { consentimientosClub, RUTA_CLUBES, tiposClub, validarClub, type TipoClub } from "@/data/clubes";
import { consentimientosTienda, envios, modalidades, productosTienda, RUTA_TIENDAS, validarTienda, type Envios, type Modalidad } from "@/data/tiendas";
import { Campo, Seccion } from "../registro/CamposPerfil";
import { CONSENTIMIENTO_CORREO, MAX_FOTOS, normalizarCorreo } from "@/data/negocios";
import EspacioFoto, { type Imagen } from "./EspacioFoto";
import { prepararFoto, prepararLogo } from "./prepararImagen";

const opcion = (activa: boolean) =>
  `cursor-pointer rounded-xl border transition has-focus-visible:ring-2 has-focus-visible:ring-champagne ${activa ? "border-champagne bg-champagne/10 text-champagne-claro" : "border-grafito hover:border-champagne/50"}`;

type Negocio = "tienda" | "club";
const negocios = [
  { clave: "tienda", titulo: "Sex shop", texto: "Vende productos, con local o por internet." },
  { clave: "club", titulo: "Club o reservado", texto: "Un lugar que recibe clientes." },
] as const;

/** Un solo formulario para todos los negocios: lo común se escribe una vez y cada tipo muestra sus propios campos. */
export default function FormularioNegocio({ inicial = "" }: { inicial?: Negocio | "" }) {
  const [negocio, setNegocio] = useState(inicial);
  const club = negocio === "club";
  const autorizaciones = club ? consentimientosClub : consentimientosTienda;
  const [f, setF] = useState({
    nombre: "", descripcion: "", productos: [] as string[], tipo: "" as TipoClub | "", modalidad: "" as Modalidad | "", departamento: "", ciudad: "", direccion: "", horario: "",
    envios: "" as Envios | "", whatsapp: "", telefono: "", sitio: "", instagram: "", contactoNombre: "", contactoCorreo: "", correoVisible: false, empresa_fax: "",
  });
  const fisica = club || f.modalidad === "fisica";
  const [logo, setLogo] = useState<Imagen | null>(null);
  const [fachada, setFachada] = useState<Imagen | null>(null);
  const [fotos, setFotos] = useState<Imagen[]>([]);
  const [errorFotos, setErrorFotos] = useState("");
  const [aceptados, setAceptados] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [errorLogo, setErrorLogo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState("");

  useEffect(() => () => { if (logo) URL.revokeObjectURL(logo.url); }, [logo]);

  function set<K extends keyof typeof f>(k: K, v: (typeof f)[K]) { setF((s) => ({ ...s, [k]: v })); }

  async function elegirLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const a = e.target.files?.[0];
    e.target.value = "";
    if (!a) return;
    setErrorLogo("");
    try {
      const archivo = await prepararLogo(a);
      setLogo({ archivo, url: URL.createObjectURL(archivo) });
    } catch (x) {
      setErrorLogo(x instanceof Error ? x.message : "No pudimos leer esta imagen.");
    }
  }

  async function elegirFotos(archivos: File[], esFachada: boolean) {
    setErrorFotos("");
    const libres = esFachada ? 1 : MAX_FOTOS - fotos.length;
    if (archivos.length > libres) setErrorFotos(`Puedes subir hasta ${MAX_FOTOS} fotos del negocio. Agregamos las primeras.`);
    for (const a of archivos.slice(0, libres)) {
      try {
        const archivo = await prepararFoto(a);
        const nueva = { archivo, url: URL.createObjectURL(archivo) };
        if (esFachada) setFachada(nueva);
        else setFotos((s) => (s.length < MAX_FOTOS ? [...s, nueva] : s));
      } catch (x) {
        setErrorFotos(x instanceof Error ? x.message : "No pudimos leer esta imagen.");
      }
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const correo = normalizarCorreo(f.contactoCorreo);
    const datos = { ...f, correo: f.correoVisible ? correo : "" };
    const v = club ? validarClub(datos) : validarTienda(datos);
    if ("error" in v) return setError(v.error);
    if (f.contactoNombre.trim().length < 3) return setError("Escribe el nombre de quien registra el negocio.");
    if (correo === null) return setError("Revisa tu correo.");
    if (f.correoVisible && !correo) return setError("Escribe el correo que quieres mostrar en el anuncio o desmarca la casilla.");
    if (autorizaciones.some((c) => !aceptados[c.id])) return setError("Para enviar el registro debes aceptar las tres autorizaciones.");
    setError("");
    setEnviando(true);
    try {
      const cuerpo = new FormData();
      cuerpo.set("datos", JSON.stringify({ ...f, aceptados }));
      if (logo) cuerpo.set("logo", logo.archivo, "logo");
      if (fisica && fachada) cuerpo.set("fachada", fachada.archivo, "fachada");
      for (const x of fotos) cuerpo.append("foto", x.archivo, "foto");
      const r = await fetch(club ? "/api/clubes" : "/api/tiendas", { method: "POST", body: cuerpo });
      const d = (await r.json().catch(() => ({}))) as { error?: string; slug?: string };
      if (!r.ok || !d.slug) throw new Error(d.error ?? "No se pudo enviar. Intenta de nuevo.");
      setEnviado(d.slug);
      window.scrollTo({ top: 0 });
    } catch (x) {
      setError(x instanceof Error && x.name !== "TypeError" ? x.message : "No se pudo enviar. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado && club) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-5xl">Recibimos tu registro</h1>
        <p className="mt-5 text-lg leading-relaxed text-niebla">
          Vamos a revisar los datos de {f.nombre}. Cuando lo publiquemos aparecerá en la página de clubes y reservados.
        </p>
        <Link href={RUTA_CLUBES} className="boton mt-8">Ver clubes y reservados</Link>
      </div>
    );
  }
  if (enviado) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-5xl">Tu tienda ya está publicada</h1>
        <p className="mt-5 text-lg leading-relaxed text-niebla">
          {f.nombre} ya aparece en la página de sex shops.{(fotos.length > 0 || (fisica && fachada)) && " Las fotos se verán cuando las revisemos."} Si necesitas cambiar o retirar el anuncio, escríbenos desde{" "}
          <Link href="/ayuda" className="text-champagne hover:underline">Ayuda</Link>.
        </p>
        <Link href={`${RUTA_TIENDAS}/${enviado}`} className="boton mt-8">Ver mi tienda</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10">
      <h1 className="font-display text-4xl text-balance sm:text-5xl">Registrar mi negocio</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-niebla">
        Es gratis y no necesitas crear una cuenta ni enviar documentos.
        {negocio && (club ? " Revisamos los datos del lugar antes de publicarlo." : " El anuncio se publica apenas envías el formulario.")}{" "}
        <Link href="/registrar-negocio/ejemplo" target="_blank" className="text-champagne hover:underline">Mira un ejemplo</Link>.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={enviar} onChange={() => setError("")} noValidate className="grid h-fit gap-6 rounded-2xl border border-grafito bg-carbon/60 p-5 sm:grid-cols-2 sm:p-8">
          <fieldset className="sm:col-span-2">
            <legend className="etiqueta">¿Qué negocio tienes? *</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {negocios.map((n) => (
                <label key={n.clave} className={`p-4 ${opcion(negocio === n.clave)}`}>
                  <input type="radio" name="negocio" className="sr-only" checked={negocio === n.clave} onChange={() => { setNegocio(n.clave); setAceptados({}); }} />
                  <span className="block font-label">{n.titulo}</span>
                  <span className="mt-1 block text-sm text-niebla">{n.texto}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {negocio && (
          <>
          <div className="sm:col-span-2">
            <span className="etiqueta">Logo (opcional)</span>
            <div className="flex items-center gap-4">
              <label className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border-dashed text-center text-sm text-niebla ${opcion(!!logo)}`}>
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo.url} alt="Logo elegido" className="h-full w-full object-contain" />
                ) : "Subir logo"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Subir logo" onChange={(e) => void elegirLogo(e)} />
              </label>
              <div className="text-sm text-niebla">
                <p>PNG, JPG o WEBP. Solo el logo del negocio, sin fotos de personas.</p>
                {logo ? (
                  <button type="button" onClick={() => setLogo(null)} className="mt-1 text-champagne hover:underline">Quitar logo</button>
                ) : <p className="mt-1">{club ? "Si no subes uno, el anuncio sale sin logo." : "Si no subes uno, mostramos la inicial de la tienda."}</p>}
                {errorLogo && <p role="alert" className="mt-1 text-red-200">{errorLogo}</p>}
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Campo id="t-nombre" etiqueta={club ? "Nombre del lugar *" : "Nombre de la tienda *"}>
              <input id="t-nombre" className="campo" maxLength={60} autoComplete="organization" value={f.nombre} onChange={(e) => set("nombre", e.target.value)} />
            </Campo>
          </div>
          <div className="sm:col-span-2">
            <Campo id="t-desc" etiqueta="Descripción *" ayuda={club ? `Solo sobre el lugar, sin anunciar personas. ${f.descripcion.length} de 500` : `${f.descripcion.length} de 500`}>
              <textarea id="t-desc" rows={4} className="campo" maxLength={500} placeholder={club ? "Cómo es el lugar: ambiente, música, servicios del local" : "Qué vende la tienda y qué la hace especial"} value={f.descripcion} onChange={(e) => set("descripcion", e.target.value)} />
            </Campo>
          </div>
          {club ? (
          <fieldset className="sm:col-span-2">
            <legend className="etiqueta">Tipo de lugar *</legend>
            <div className="flex flex-wrap gap-2">
              {tiposClub.map((t) => (
                <label key={t.clave} className={`flex min-h-11 items-center px-4 text-sm ${opcion(f.tipo === t.clave)}`}>
                  <input type="radio" name="tipo" className="sr-only" checked={f.tipo === t.clave} onChange={() => set("tipo", t.clave)} />
                  {t.texto}
                </label>
              ))}
            </div>
          </fieldset>
          ) : (
          <fieldset className="sm:col-span-2">
            <legend className="etiqueta">Qué vende</legend>
            <div className="flex flex-wrap gap-2">
              {productosTienda.map((p) => (
                <label key={p} className={`flex min-h-11 items-center px-4 text-sm ${opcion(f.productos.includes(p))}`}>
                  <input type="checkbox" className="sr-only" checked={f.productos.includes(p)} onChange={(e) => set("productos", e.target.checked ? [...f.productos, p] : f.productos.filter((x) => x !== p))} />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
          )}

          <Seccion titulo="Dónde atiende">
            <div className="grid gap-5 sm:grid-cols-2">
              {!club && <fieldset className="sm:col-span-2">
                <legend className="etiqueta">¿La tienda tiene local? *</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {modalidades.map((m) => (
                    <label key={m.clave} className={`p-4 ${opcion(f.modalidad === m.clave)}`}>
                      <input type="radio" name="modalidad" className="sr-only" checked={f.modalidad === m.clave}
                        onChange={() => setF((s) => ({ ...s, modalidad: m.clave, envios: m.clave === "virtual" && s.envios === "no" ? "" : s.envios }))} />
                      <span className="block font-label">{m.titulo}</span>
                      <span className="mt-1 block text-sm text-niebla">{m.texto}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}
              {(club || f.modalidad) && (
                <>
                  {!fisica && <p className="text-sm text-niebla sm:col-span-2">Elige la ciudad desde donde despacha. No publicamos ninguna dirección.</p>}
                  <SelectorUbicacion departamento={f.departamento} ciudad={f.ciudad} idPrefijo="negocio" requerido onCambio={(d, c) => setF((s) => ({ ...s, departamento: d, ciudad: c }))} />
                  {fisica && (
                    <>
                      <Campo id="t-dir" etiqueta="Dirección del local *" ayuda="Se publica para que los clientes lleguen.">
                        <input id="t-dir" className="campo" maxLength={120} placeholder="Calle 00 # 00-00, local 0" value={f.direccion} onChange={(e) => set("direccion", e.target.value)} />
                      </Campo>
                      <Campo id="t-hor" etiqueta="Horario">
                        <input id="t-hor" className="campo" maxLength={80} placeholder={club ? "Jueves a sábado, 8 p. m. a 3 a. m." : "Lunes a sábado, 10 a. m. a 8 p. m."} value={f.horario} onChange={(e) => set("horario", e.target.value)} />
                      </Campo>
                    </>
                  )}
                  {!club && <div className="sm:col-span-2">
                    <Campo id="t-env" etiqueta="Envíos *">
                      <select id="t-env" className="campo" value={f.envios} onChange={(e) => set("envios", e.target.value as Envios)}>
                        <option value="">Elige una opción</option>
                        {envios.filter((x) => fisica || x.clave !== "no").map((x) => <option key={x.clave} value={x.clave}>{x.texto}</option>)}
                      </select>
                    </Campo>
                  </div>}
                </>
              )}
            </div>
          </Seccion>

          {(club || f.modalidad) && (
          <Seccion titulo="Fotos del negocio" ayuda={`Opcional. Muestra el ${club ? "lugar" : "local o los productos"}, sin personas. Revisamos las fotos antes de mostrarlas en el anuncio.`}>
            <div className="grid gap-5">
              {fisica && (
                <div>
                  <p className="etiqueta">Fachada</p>
                  <div className="sm:max-w-md">
                    <EspacioFoto titulo={fachada ? "Foto de la fachada" : "Subir foto de la fachada"} ancho imagen={fachada} onElegir={(a) => void elegirFotos(a, true)} onQuitar={() => setFachada(null)} />
                  </div>
                  <p className="mt-1 text-sm text-niebla">La entrada vista desde la calle, para que los clientes reconozcan el lugar.</p>
                </div>
              )}
              <div>
                <p className="etiqueta">{fisica ? "Más fotos" : "Fotos"} ({fotos.length} de {MAX_FOTOS})</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {fotos.map((x, i) => <EspacioFoto key={x.url} titulo={`Foto ${i + 1}`} imagen={x} onQuitar={() => setFotos((s) => s.filter((y) => y !== x))} />)}
                  {fotos.length < MAX_FOTOS && <EspacioFoto titulo="Subir fotos" varias onElegir={(a) => void elegirFotos(a, false)} />}
                </div>
              </div>
              {errorFotos && <p role="alert" className="text-sm text-red-200">{errorFotos}</p>}
            </div>
          </Seccion>
          )}

          <Seccion titulo="Contacto para clientes" ayuda={club ? "Se publica en el anuncio. Agrega al menos uno." : "Se publica en el anuncio de la tienda."}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="t-wa" etiqueta={club ? "WhatsApp" : "WhatsApp *"}><input id="t-wa" type="tel" className="campo" maxLength={20} placeholder="300 000 0000" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></Campo>
              <Campo id="t-tel" etiqueta="Otro teléfono"><input id="t-tel" type="tel" className="campo" maxLength={20} value={f.telefono} onChange={(e) => set("telefono", e.target.value)} /></Campo>
              <Campo id="t-web" etiqueta="Página web"><input id="t-web" inputMode="url" autoCapitalize="none" className="campo" maxLength={200} placeholder="minegocio.com" value={f.sitio} onChange={(e) => set("sitio", e.target.value)} /></Campo>
              <Campo id="t-ig" etiqueta="Instagram"><input id="t-ig" autoCapitalize="none" className="campo" maxLength={80} placeholder="@minegocio" value={f.instagram} onChange={(e) => set("instagram", e.target.value)} /></Campo>
            </div>
          </Seccion>

          <Seccion titulo="Quién registra el negocio" ayuda="Tu nombre es privado. Tu correo también, a menos que marques la casilla.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="t-cn" etiqueta="Tu nombre *"><input id="t-cn" className="campo" maxLength={80} autoComplete="name" value={f.contactoNombre} onChange={(e) => set("contactoNombre", e.target.value)} /></Campo>
              <Campo id="t-cc" etiqueta="Tu correo" ayuda="Opcional, por si necesitamos escribirte."><input id="t-cc" type="email" className="campo" maxLength={120} autoComplete="email" value={f.contactoCorreo} onChange={(e) => set("contactoCorreo", e.target.value)} /></Campo>
              <label className="flex cursor-pointer gap-3 text-sm leading-relaxed sm:col-span-2">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" checked={f.correoVisible} onChange={(e) => set("correoVisible", e.target.checked)} />
                <span>{CONSENTIMIENTO_CORREO.texto}</span>
              </label>
            </div>
            <div className="hidden" aria-hidden="true">
              <label>No llenar<input tabIndex={-1} autoComplete="off" value={f.empresa_fax} onChange={(e) => set("empresa_fax", e.target.value)} /></label>
            </div>
          </Seccion>

          <Seccion titulo="Autorizaciones">
            <div className="space-y-3">
              {autorizaciones.map((c) => (
                <label key={c.id} className="flex cursor-pointer gap-3 text-sm leading-relaxed">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-champagne" checked={!!aceptados[c.id]} onChange={(e) => setAceptados((s) => ({ ...s, [c.id]: e.target.checked }))} />
                  <span>{c.texto}</span>
                </label>
              ))}
              <p className="text-sm text-niebla">
                Lee los <Link href="/terminos" target="_blank" className="text-champagne hover:underline">Términos</Link> y la{" "}
                <Link href="/privacidad" target="_blank" className="text-champagne hover:underline">Política de privacidad</Link>.
              </p>
            </div>
          </Seccion>

          <div className="sm:col-span-2">
            {error && <p role="alert" className="mb-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
            <button type="submit" className="boton w-full" disabled={enviando}>{enviando ? "Enviando…" : club ? "Enviar registro" : "Publicar tienda"}</button>
          </div>
          </>
          )}
        </form>

        {negocio && <aside className="hidden h-fit lg:sticky lg:top-24 lg:block">
          <h2 className="mb-3 font-label text-sm text-niebla">Así se verá tu anuncio</h2>
          {club
            ? <TarjetaClub club={{ ...f, tipo: f.tipo || undefined, logo: logo?.url, fachada: fachada?.url }} />
            : <TarjetaTienda previa tienda={{ ...f, modalidad: f.modalidad || undefined, envios: f.envios || undefined, logo: logo?.url, fachada: fisica ? fachada?.url : undefined }} />}
        </aside>}
      </div>
    </div>
  );
}
