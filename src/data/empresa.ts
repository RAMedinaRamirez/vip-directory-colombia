/**
 * Datos del responsable del tratamiento (se pueden cambiar con variables NEXT_PUBLIC_* al compilar).
 */
export const empresa = {
  nombre: process.env.NEXT_PUBLIC_RESPONSABLE ?? "Rafael Medina (VIP Directory Colombia)",
  nit: process.env.NEXT_PUBLIC_NIT ?? "80024929",
  correo: process.env.NEXT_PUBLIC_CORREO_CONTACTO ?? "divinasvip1@gmail.com",
  ciudad: process.env.NEXT_PUBLIC_CIUDAD_RESPONSABLE ?? "Colombia",
};
