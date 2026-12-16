export function GameBadge({
  name,
  accent = "#8b5cf6",
}: {
  name: string;
  accent?: string | null;
}) {
  const color = accent ?? "#8b5cf6";
  return (
    <span
      className="inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      style={{
        color,
        borderColor: `${color}55`,
        backgroundColor: `${color}1f`,
      }}
    >
      {name}
    </span>
  );
}