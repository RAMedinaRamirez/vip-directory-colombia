import type { Plan } from "@/data/perfiles";

export function InsigniaPlan({ plan }: { plan: Plan }) {
  if (plan === "gratuito") return null;
  return (
    <span
      className={`rounded-full px-2.5 py-1 font-label text-[11px] font-medium tracking-widest uppercase ${
        plan === "vip" ? "bg-champagne text-onix" : "border border-champagne/60 bg-onix/60 text-champagne"
      }`}
    >
      {plan === "vip" ? "VIP" : "Premium"}
    </span>
  );
}

export function InsigniaVerificado({ verificado, grande = false }: { verificado: boolean; grande?: boolean }) {
  if (!verificado) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-onix/70 px-2.5 py-1 font-label tracking-wide text-champagne-claro ${grande ? "text-sm" : "text-[11px]"}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M8 1 L10 3 H13 V6 L15 8 L13 10 V13 H10 L8 15 L6 13 H3 V10 L1 8 L3 6 V3 H6 Z" fill="#CBB68A" />
        <path d="M5.2 8.2 L7.1 10 L10.8 6.2" stroke="#0B0B0C" strokeWidth="1.6" fill="none" />
      </svg>
      Verificada
    </span>
  );
}

export function InsigniaFundadora({ fundadora, grande = false }: { fundadora?: boolean; grande?: boolean }) {
  if (!fundadora) return null;
  return (
    <span
      title="Una de las primeras perfiles verificadas del directorio"
      className={`inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-onix/70 px-2.5 py-1 font-label tracking-widest text-champagne uppercase ${grande ? "text-xs" : "text-[10px]"}`}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden="true">
        <path d="M8 1.5 L13 6 L8 14.5 L3 6 Z" fill="none" stroke="#CBB68A" strokeWidth="1.3" />
        <path d="M3 6 H13" stroke="#CBB68A" strokeWidth="1.1" />
      </svg>
      Fundadora
    </span>
  );
}
