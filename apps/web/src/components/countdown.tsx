"use client";

import { useEffect, useState } from "react";

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({
  target,
  label,
  tone = "purple",
}: {
  target: string;
  label?: string;
  tone?: "purple" | "green";
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const end = new Date(target).getTime();
  const box = `neon-box ${tone === "green" ? "neon-green" : ""}`;

  if (now === null) {
    return <div className={`${box} min-h-[5.5rem]`} aria-hidden />;
  }

  const left = end - now;
  if (Number.isNaN(end) || left <= 0) {
    return (
      <div className={box}>
        <p className="text-sm font-semibold uppercase tracking-wide">
          {label ? `${label} : terminé` : "Terminé"}
        </p>
      </div>
    );
  }

  const t = split(left);
  const cells: [string, string][] = [
    [pad(t.days), "Jours"],
    [pad(t.hours), "Heures"],
    [pad(t.minutes), "Min"],
    [pad(t.seconds), "Sec"],
  ];

  return (
    <div className={box} role="timer" aria-label={label ?? "Compte à rebours"}>
      {label && (
        <p className="text-xs font-semibold uppercase tracking-widest opacity-80">
          {label}
        </p>
      )}
      <div className="mt-1 flex items-start justify-center gap-2">
        {cells.map(([value, unit], i) => (
          <div key={unit} className="flex items-start gap-2">
            <div className="text-center">
              <p className="font-display text-3xl font-extrabold leading-none tabular-nums">
                {value}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider opacity-70">
                {unit}
              </p>
            </div>
            {i < cells.length - 1 && (
              <span className="font-display text-3xl font-extrabold leading-none opacity-60">
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}