import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { formatParis } from "@/lib/datetime";

const statusStyles: Record<string, { label: string; className: string }> = {
  VALIDATED: { label: "Terminé", className: "bg-green-500/15 text-green-300" },
  SCHEDULED: { label: "Programmé", className: "bg-blue-500/15 text-blue-300" },
  TO_SCHEDULE: { label: "À programmer", className: "bg-gray-500/15 text-gray-300" },
  AWAITING_RESULT: { label: "Score attendu", className: "bg-yellow-500/15 text-yellow-300" },
  VERIFICATION_NEEDED: { label: "Vérification", className: "bg-orange-500/15 text-orange-300" },
  DISPUTED: { label: "Litige", className: "bg-red-500/15 text-red-300" },
  FORFEIT: { label: "Forfait", className: "bg-gray-500/15 text-gray-300" },
  CANCELLED: { label: "Annulé", className: "bg-gray-500/15 text-gray-300" },
};

type Props = {
  href: string;
  homeName: string;
  awayName: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  scheduledAt: Date | null;
  subtitle?: string;
  accent?: string | null;
  homeColor?: string | null;
  awayColor?: string | null;
};

export function MatchCard({
  href,
  homeName,
  awayName,
  homeScore,
  awayScore,
  status,
  scheduledAt,
  subtitle,
  accent,
  homeColor,
  awayColor,
}: Props) {
  const finished = status === "VALIDATED" && homeScore !== null && awayScore !== null;
  const h = homeScore ?? 0;
  const a = awayScore ?? 0;
  const style = statusStyles[status] ?? statusStyles.TO_SCHEDULE;

  return (
    <Link
      href={href}
      className="glow-card glass block rounded-xl p-4"
      style={{ "--accent": accent ?? "#8b5cf6" } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate text-gray-400">{subtitle ?? ""}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${style.className}`}>
          {style.label}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <Avatar name={homeName} size={48} color={homeColor} />
          <span
            className={`w-full truncate text-sm font-semibold ${
              finished && h > a ? "text-white" : "text-gray-200"
            }`}
          >
            {homeName}
          </span>
        </div>

        <div className="text-center">
          {finished ? (
            <p className="text-3xl font-extrabold tabular-nums text-white">
              {h}
              <span className="px-1 text-gray-500">-</span>
              {a}
            </p>
          ) : (
            <p className="text-xl font-extrabold text-gradient">VS</p>
          )}
          {!finished && scheduledAt && (
            <p className="mt-1 text-[11px] text-gray-400">{formatParis(scheduledAt)}</p>
          )}
        </div>

        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <Avatar name={awayName} size={48} color={awayColor} />
          <span
            className={`w-full truncate text-sm font-semibold ${
              finished && a > h ? "text-white" : "text-gray-200"
            }`}
          >
            {awayName}
          </span>
        </div>
      </div>
    </Link>
  );
}