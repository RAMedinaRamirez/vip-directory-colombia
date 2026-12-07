import Link from "next/link";
import Aviso from "@/components/Aviso";
import { empresa } from "@/data/empresa";

export const metadata = { title: "Panel de modelos" };

export default function PaginaIngresar() {
  return (
    <Aviso titulo="Panel de modelos, muy pronto">
      <p>
        En la versión de prueba todavía no hay inicio de sesión para modelos. Si quieres cambiar, pausar o eliminar tu perfil, escríbenos a{" "}
        <a className="text-champagne" href={`mailto:${empresa.correo}`}>{empresa.correo}</a> desde el correo con el que te registraste.
      </p>
      <Link href="/registro" className="boton mt-8">Publicar un perfil</Link>
    </Aviso>
  );
}
