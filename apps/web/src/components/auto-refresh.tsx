"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

function isEditing(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const wasPending = useRef(false);

  useEffect(() => {
    setUpdatedAt(new Date());
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== "visible" || isEditing()) return;
      startTransition(() => {
        router.refresh();
      });
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);

  useEffect(() => {
    if (wasPending.current && !isPending) setUpdatedAt(new Date());
    wasPending.current = isPending;
  }, [isPending]);

  const time = updatedAt
    ? updatedAt.toLocaleTimeString("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border border-blue-500/30 bg-[color:var(--el-bg)]/90 px-3 py-1 text-xs text-gray-300 backdrop-blur">
      <span
        className={`live-dot inline-block h-2 w-2 rounded-full ${
          isPending ? "bg-yellow-400" : "bg-green-400"
        }`}
      />
      <span>En direct{time ? ` · ${time}` : ""}</span>
    </div>
  );
}