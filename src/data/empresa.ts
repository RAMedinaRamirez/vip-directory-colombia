/**
 * Datos del responsable del tratamiento. Cambiar antes de abrir al público
 * (o definir las variables NEXT_PUBLIC_* en Vercel).
 */
export const empresa = {
  nombre: process.env.NEXT_PUBLIC_RESPONSABLE ?? "VIP Directory Colombia",
  nit: process.env.NEXT_PUBLIC_NIT ?? "",
  correo: process.env.NEXT_PUBLIC_CORREO_CONTACTO ?? "privacidad@vipdirectorycolombia.com",
  ciudad: process.env.NEXT_PUBLIC_CIUDAD_RESPONSABLE ?? "Colombia",
};
