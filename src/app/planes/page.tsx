import Link from "next/link";
import Aviso from "@/components/Aviso";
import Planes from "./Planes";

export const metadata = { title: "Planes" };

export default function PaginaPlanes() {
  if (process.env.PAGOS_ACTIVOS === "1") return <Planes />;
  return (
    <Aviso titulo="Publicar es gratis durante la prueba">
      <p>Los planes Premium y VIP, con más visibilidad y pago en pesos colombianos, se activarán más adelante. Por ahora, todos los perfiles aprobados se publican sin costo.</p>
      <Link href="/registro" className="boton mt-8">Publicar mi perfil</Link>
    </Aviso>
  );
}
