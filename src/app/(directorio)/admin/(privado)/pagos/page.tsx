import { Suspense } from "react";
import { exigirAdmin } from "@/lib/servidor/sesion";
import AdminPagos from "./AdminPagos";

export const metadata = { title: "Pagos · Administración" };

async function Contenido() {
  await exigirAdmin();
  return <AdminPagos />;
}

export default function Pagina() {
  return (
    <Suspense>
      <Contenido />
    </Suspense>
  );
}
