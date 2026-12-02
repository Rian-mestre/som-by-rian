const formatters = new Map<number, Intl.NumberFormat>();

/** Número no formato brasileiro, com casas decimais fixas. */
export function fmt(value: number, digits = 1): string {
  let formatter = formatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(digits, formatter);
  }
  return formatter.format(value);
}

/** Aceita vírgula ou ponto como separador decimal. Retorna null se não for número. */
export function parseNumber(text: string): number | null {
  const normalized = text.trim().replace(/\s/g, "").replace(",", ".");
  if (normalized === "" || normalized === "." || normalized === "-") return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** dB com sinal: +1,2 / −3,0 (sinal de menos tipográfico). */
export function fmtDb(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return fmt(0, digits);
  return (rounded > 0 ? "+" : "−") + fmt(Math.abs(rounded), digits);
}

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
