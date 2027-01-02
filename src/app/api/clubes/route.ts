import { crearClub } from "@/lib/servidor/clubes";
import { recibirNegocio } from "@/lib/servidor/negocios";

/** Registro público de clubes y reservados, sin cuenta. Queda pendiente hasta que el administrador lo publique. */
export const POST = (req: Request) => recibirNegocio(req, crearClub);
