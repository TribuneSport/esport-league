import { initialsOf } from "@/components/avatar";

export function GameCover({
  name,
  accent,
  className = "h-32",
}: {
  name: string;
  accent?: string | null;
  className?: string;
}) {
  const c = accent ?? "#8b5cf6";
  return (
    <div
      className={`relative overflow-hidden rounded-lg ${className}`}
      style={{
        background: `linear-gradient(135deg, ${c} 0%, ${c}66 45%, #07050f 100%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, rgba(255,255,255,0.14) 0 2px, transparent 2px 14px)",
        }}
      />
      <div
        className="absolute -right-8 -top-8 h-36 w-36 rounded-full blur-2xl"
        style={{ backgroundColor: `${c}99` }}
      />
      <span className="font-display absolute bottom-1 left-3 select-none text-6xl font-black tracking-tighter text-white/90 drop-shadow-lg">
        {initialsOf(name)}
      </span>
    </div>
  );
}