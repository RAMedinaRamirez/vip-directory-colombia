import "server-only";
import { grupos, productosDe } from "@/data/creditos";
import { CREDITOS_REFERIDO } from "@/data/fundadoras";
import { formatoCOP } from "@/lib/slug";
const lista = grupos.map((g) => ({ nombre: g.titulo, precio: `desde ${formatoCOP(Math.min(...productosDe(g.tipo).map((p) => p.precio)))}` }));

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Correo de anuncio publicado: enlace directo al anuncio, créditos de Fundadora (si los hay), lista corta de planes y botón para ingresar. */
export function correoAprobacion({ nombre, creditos, fundadora, slug, origen }: { nombre: string; slug: string; creditos: number; fundadora: boolean; origen: string }) {
  const anuncio = `${origen}/modelos/${encodeURIComponent(slug)}`;
  const ingresar = `${origen}/ingresar`;
  const regalo = fundadora && creditos > 0
    ? `Eres Fundadora: te regalamos ${formatoCOP(creditos)} de saldo en tu cuenta para activar Premium, VIP, portada o estados.`
    : "";
  const referido = `En «Mi perfil» encontrarás tu enlace de referido: por cada persona verificada que llegue con él sumas ${formatoCOP(CREDITOS_REFERIDO)} a tu saldo.`;

  const texto = [
    `Hola, ${nombre}. Tu anuncio fue aprobado y ya está publicado en VIP Directory Colombia.`,
    `Mira tu anuncio aquí: ${anuncio}`,
    regalo,
    "Lo que puedes activar con tu saldo:",
    ...lista.map((p) => `- ${p.nombre}: ${p.precio}`),
    referido,
    `Inicia sesión aquí: ${ingresar}`,
    "El saldo solo paga la publicidad de tu perfil: no se retira ni se transfiere.",
  ].filter(Boolean).join("\n\n");

  const filas = lista
    .map((p) => `<tr><td style="padding:8px 0;border-bottom:1px solid #2A2A2E;color:#F5F2EC;font-size:14px">${escapar(p.nombre)}</td><td style="padding:8px 0;border-bottom:1px solid #2A2A2E;color:#CBB68A;font-size:14px;text-align:right;white-space:nowrap">${p.precio}</td></tr>`)
    .join("");

  const html = `<!DOCTYPE html><html lang="es"><body style="margin:0;background:#0B0B0C;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0B0C;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#161618;border:1px solid #2A2A2E;border-radius:16px;padding:28px">
<tr><td style="font-family:Georgia,serif;font-size:26px;letter-spacing:4px;color:#CBB68A;text-align:center">VIP</td></tr>
<tr><td style="font-size:10px;letter-spacing:3px;color:#A9A9AE;text-align:center;padding-bottom:20px">DIRECTORY · COLOMBIA</td></tr>
<tr><td style="font-family:Georgia,serif;font-size:24px;color:#F5F2EC;padding-bottom:8px">Tu anuncio ya está publicado</td></tr>
<tr><td style="font-size:15px;line-height:1.5;color:#A9A9AE;padding-bottom:16px">Hola, ${escapar(nombre)}. Aprobamos tu anuncio y ya se puede ver en el directorio.</td></tr>
<tr><td align="center" style="padding:4px 0 10px"><a href="${escapar(anuncio)}" style="display:inline-block;background:#CBB68A;color:#0B0B0C;text-decoration:none;font-size:14px;letter-spacing:2px;font-weight:bold;padding:14px 28px;border-radius:999px">VER MI ANUNCIO</a></td></tr>
<tr><td align="center" style="font-size:12px;line-height:1.5;color:#A9A9AE;padding-bottom:20px;word-break:break-all">O abre este enlace: <a href="${escapar(anuncio)}" style="color:#CBB68A">${escapar(anuncio)}</a></td></tr>
${regalo ? `<tr><td style="background:#CBB68A;border-radius:12px;padding:16px;color:#0B0B0C;font-size:15px;line-height:1.5"><strong style="font-size:20px;display:block">${formatoCOP(creditos)} de saldo</strong>Eres Fundadora: úsalos para activar Premium, VIP o estados en la portada.</td></tr><tr><td style="height:16px"></td></tr>` : ""}
<tr><td style="font-size:11px;letter-spacing:2px;color:#CBB68A;padding-bottom:4px">SÉ MÁS VISIBLE CON TU SALDO</td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${filas}</table></td></tr>
<tr><td align="center" style="padding:24px 0 8px"><a href="${escapar(ingresar)}" style="display:inline-block;border:1px solid #CBB68A;color:#CBB68A;text-decoration:none;font-size:14px;letter-spacing:2px;font-weight:bold;padding:13px 27px;border-radius:999px">INICIAR SESIÓN</a></td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#A9A9AE;padding-top:12px">${escapar(referido)}</td></tr>
<tr><td style="font-size:11px;line-height:1.5;color:#6f6f74;padding-top:16px">El saldo solo paga la publicidad de tu perfil: no se retira ni se transfiere. Solo mayores de 18 años.</td></tr>
</table></td></tr></table></body></html>`;

  return { asunto: "Tu anuncio ya está publicado", texto, html };
}
