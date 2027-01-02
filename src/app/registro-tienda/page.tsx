import { redirect } from "next/navigation";
import { RUTA_REGISTRO_TIENDA } from "@/data/tiendas";

/** Enlace anterior del registro de sex shops; ahora comparte formulario con los clubes. */
export default function PaginaRegistroTienda() {
  redirect(RUTA_REGISTRO_TIENDA);
}
