import { redirect } from "next/navigation";

/** Las compras de visibilidad ahora están en la pestaña principal de Mi perfil. */
export default function Visibilidad() {
  redirect("/mi-perfil#creditos");
}
