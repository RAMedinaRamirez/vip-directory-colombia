import { redirect } from "next/navigation";

/** Los planes y precios solo se ven en Mi perfil (quien no ha ingresado pasa por el inicio de sesión). */
export default function PaginaPlanes() {
  redirect("/mi-perfil#creditos");
}
