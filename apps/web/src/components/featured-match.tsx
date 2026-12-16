import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Countdown } from "@/components/countdown";
import { formatParis } from "@/lib/datetime";

type Props = {
  href: string;
  tag: string;
  competitionName: string;
  homeName: string;
  awayName: string;
  homeColor?: string | null;
  awayColor?: string | null;
  scheduledAt: Date | null;
  score?: { home: number; away: number } | null;
};

function Podium({
  name,
  color,
  fallback,
}: {
  name: string;
  color?: string | null;
  fallback: string;
}) {
  const glow = color ?? fallback;
  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="podium float-slow"
        style={{ "--glow": glow } as React.CSSProperties}
      >
        <Avatar name={name} size={120} color={glow} />
      </div>
      <p className="font-display mt-9 max-w-[14rem] truncate text-xl font-bold sm:text-2xl">
        {name}
      </p>
    </div>
  );
}

export function FeaturedMatch({
  href,
  tag,
  competitionName,
  homeName,
  awayName,
  homeColor,
  awayColor,
  scheduledAt,
  score,
}: Props) {
  const future = scheduledAt !== null && scheduledAt.getTime() > Date.now();

  return (
    <section className="hero-bg border-b border-blue-500/20">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 md:grid-cols-[1fr_auto_1fr]">
        <Podium name={homeName} color={homeColor} fallback="#3b82f6" />

        <div className="text-center">
          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-blue-200">
            {tag}
          </span>
          <h1 className="font-display mt-3 max-w-md text-2xl font-extrabold uppercase sm:text-4xl">
            {competitionName}
          </h1>

          {score ? (
            <p className="vs-glow font-display mt-4 text-6xl font-black tabular-nums">
              {score.home} - {score.away}
            </p>
          ) : (
            <p className="vs-glow font-display mt-4 text-5xl font-black">VS</p>
          )}

          {scheduledAt && (
            <p className="mt-2 text-sm text-gray-300">{formatParis(scheduledAt)}</p>
          )}

          {future && scheduledAt && (
            <div className="mx-auto mt-4 max-w-xs">
              <Countdown target={scheduledAt.toISOString()} label="Coup d’envoi dans" />
            </div>
          )}

          <Link
            href={href}
            className="btn-neon mt-5 inline-block rounded-lg px-6 py-2.5 font-bold uppercase tracking-wide"
          >
            {score ? "Voir le match" : "Suivre le match"}
          </Link>
        </div>

        <Podium name={awayName} color={awayColor} fallback="#ef4444" />
      </div>
    </section>
  );
}