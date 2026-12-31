import { NextResponse } from "next/server";
import { cerrarSesionCuenta } from "@/lib/servidor/cuentas";

export async function POST(req: Request) {
  await cerrarSesionCuenta();
  return NextResponse.redirect(new URL("/ingresar", req.url), 303);
}
