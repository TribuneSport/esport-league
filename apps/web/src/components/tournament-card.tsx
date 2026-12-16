import Link from "next/link";
import { GameBadge } from "@/components/game-badge";
import { GameCover } from "@/components/game-cover";

type Props = {
  href: string;
  name: string;
  gameName: string;
  accent?: string | null;
  modeName: string;
  registered: number;
  max: number;
  statusLabel: string;
  startsAt: Date | null;
};

export function TournamentCard({
  href,
  name,
  gameName,
  accent,
  modeName,
  registered,
  max,
  statusLabel,
  startsAt,
}: Props) {
  const percent = Math.min(100, Math.round((registered / Math.max(1, max)) * 100));
  const color = accent ?? "#8b5cf6";
  const start = startsAt
    ? startsAt.toLocaleDateString("fr-FR", {
        timeZone: "Europe/Paris",
        day: "2-digit",
        month: "short",
      })
    : null;

  return (
    <Link
      href={href}
      className="glow-card glass block rounded-xl p-3"
      style={{ "--accent": color } as React.CSSProperties}
    >
      <GameCover name={gameName} accent={accent} className="h-32" />
      <div className="px-1 pb-1 pt-3">
        <div className="flex items-center justify-between gap-2">
          <GameBadge name={gameName} accent={accent} />
          <span className="text-[11px] text-gray-400">{statusLabel}</span>
        </div>
        <p className="font-display mt-2 truncate text-lg font-bold">{name}</p>
        <p className="truncate text-xs text-gray-400">
          {modeName}
          {start ? ` · début le ${start}` : ""}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex justify-between text-[11px] text-gray-400">
              <span>Équipes</span>
              <span>
                {registered} / {max}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-blue-500/15">
              <div
                className="h-full rounded-full"
                style={{ width: `${percent}%`, backgroundColor: color }}
              />
            </div>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}