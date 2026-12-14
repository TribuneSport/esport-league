export function normalizeHexColor(value: string): string | null {
  const v = value.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(v) ? v : null;
}

export function relativeLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Une couleur est lisible sur le fond sombre du site si son contraste
// avec le fond atteint environ 3 pour 1 (titres et grands éléments).
export function isReadableOnDark(hex: string): boolean {
  return relativeLuminance(hex) >= 0.12;
}