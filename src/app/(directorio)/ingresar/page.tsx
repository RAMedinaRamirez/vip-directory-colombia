import { empresa } from "@/data/empresa";
import FormIngreso from "./FormIngreso";

export const metadata = { title: "Ingresar" };

export default function PaginaIngresar() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-14 text-center">
      <p className="font-label text-sm tracking-[.3em] text-champagne uppercase">Modelos</p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">Ingresar a tu cuenta</h1>
      <p className="mt-3 text-niebla">Revisa el estado de tu perfil y edita tu información pública.</p>
      <FormIngreso />
      <p className="mt-6 text-xs text-niebla">Administradores: escriban su usuario en lugar del correo.</p>
      <p className="mt-2 text-xs text-niebla">
        ¿Olvidaste tu contraseña? Escríbenos a <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a> desde el correo de tu cuenta.
      </p>
    </div>
  );
}
