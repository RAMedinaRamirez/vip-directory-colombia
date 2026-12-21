import Planes from "./Planes";

export const metadata = {
  title: "Planes y precios",
  description: "Precios en pesos colombianos para destacar tu perfil: Premium, VIP y estados en la portada.",
};

export default function PaginaPlanes() {
  // El cobro por Bre-B solo se muestra con PAGOS_ACTIVOS=1; los precios se ven siempre.
  return <Planes pagosActivos={process.env.PAGOS_ACTIVOS === "1"} />;
}
