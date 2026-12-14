const PALETTE = [
  "#3b82f6",
  "#22d3ee",
  "#a855f7",
  "#22c55e",
  "#f97316",
  "#ef4444",
  "#eab308",
  "#ec4899",
];

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Avatar({
  name,
  size = 40,
  color,
}: {
  name: string;
  size?: number;
  color?: string | null;
}) {
  const h = hash(name);
  const c1 = color ?? PALETTE[h % PALETTE.length];
  const c2 = color ? `${color}99` : PALETTE[(h >> 3) % PALETTE.length];
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-xl font-bold text-white shadow-lg"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
      }}
    >
      {initialsOf(name)}
    </span>
  );
}