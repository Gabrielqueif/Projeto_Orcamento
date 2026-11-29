import { Cloud, CloudRain, Sun } from "@phosphor-icons/react";
import type { Clima, StatusDiario } from "@/lib/api/diario";

/** Rótulo e ícone de cada clima, usados na lista da página do diário e no card da obra. */
export const CLIMAS: Record<Clima, { rotulo: string; Icone: typeof Sun }> = {
  SOL: { rotulo: "Sol", Icone: Sun },
  NUBLADO: { rotulo: "Nublado", Icone: Cloud },
  CHUVA: { rotulo: "Chuva", Icone: CloudRain },
};

export const STATUS_ESTILO: Record<StatusDiario, { rotulo: string; classe: string }> = {
  RASCUNHO: { rotulo: "Rascunho", classe: "gp-ne" },
  ENVIADO: { rotulo: "Enviado", classe: "gp-te" },
  APROVADO: { rotulo: "Aprovado", classe: "gp-ok" },
};

/** Data "AAAA-MM-DD" como data local, sem o deslocamento de fuso do `new Date(iso)`. */
export function parseData(iso: string): Date {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function formatarData(iso: string): string {
  return parseData(iso)
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    .replace(".", "")
    .toUpperCase();
}
