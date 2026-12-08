/** Devuelve el teléfono en formato internacional (+57…) o "" si no es válido. */
export function normalizarTelefono(v: unknown): string {
  if (typeof v !== "string") return "";
  const mas = v.trim().startsWith("+");
  let d = v.replace(/\D/g, "");
  if (!mas && d.length === 10 && d.startsWith("3")) d = `57${d}`;
  if (!mas && !d.startsWith("57") && d.length === 10) return "";
  return d.length >= 10 && d.length <= 15 ? `+${d}` : "";
}
