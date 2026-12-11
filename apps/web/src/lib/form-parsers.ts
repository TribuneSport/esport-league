export const FORMATS = ["LEAGUE", "LEAGUE_HOME_AWAY", "KNOCKOUT"] as const;
export type AllowedFormat = (typeof FORMATS)[number];

export function parseDate(value: string): Date | null | undefined {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function parsePoints(
  value: FormDataEntryValue | null,
  fallback: number,
): number | undefined {
  const raw = String(value ?? "").trim();
  if (raw === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 20 ? n : undefined;
}

export function parseOptionalInt(
  value: FormDataEntryValue | null,
  min: number,
  max: number,
): number | null | undefined {
  const raw = String(value ?? "").trim();
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}