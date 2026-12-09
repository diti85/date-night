"use client";

import { useEffect, useState } from "react";

function parts(target: number, now: number) {
  const diff = Math.max(0, target - now);
  return {
    done: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function useNow(intervalMs: number) {
  // null until mounted so server and client markup match.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** A date in the viewer's own time zone. Renders after mount so server and browser agree. */
export function LocalTime({ iso }: { iso: string }) {
  const now = useNow(3_600_000);
  return (
    <time dateTime={iso} className={now === null ? "invisible" : undefined}>
      {now === null ? "Loading date" : formatDateTime(iso)}
    </time>
  );
}

/** One-line countdown for the Tonight screen. */
export function CountdownLine({ iso }: { iso: string }) {
  const now = useNow(30_000);
  if (now === null) return <span className="invisible">Date night soon</span>;
  const t = parts(new Date(iso).getTime(), now);
  if (t.done) return <span>Date night is here</span>;
  const pieces = [
    t.days ? `${t.days} ${t.days === 1 ? "day" : "days"}` : null,
    t.hours ? `${t.hours} ${t.hours === 1 ? "hour" : "hours"}` : null,
    !t.days ? `${t.minutes} min` : null,
  ].filter(Boolean);
  return <span>Date night in {pieces.join(", ")}</span>;
}

/** The big ticking clock on the Plan screen. */
export function CountdownClock({ iso }: { iso: string }) {
  const now = useNow(1000);
  const t = now === null ? null : parts(new Date(iso).getTime(), now);
  const cells: [string, number | null][] = [
    ["days", t?.days ?? null],
    ["hours", t?.hours ?? null],
    ["minutes", t?.minutes ?? null],
    ["seconds", t?.seconds ?? null],
  ];
  if (t?.done) {
    return <p className="font-display text-4xl text-candle">It&apos;s date night. Go.</p>;
  }
  return (
    <div className="flex gap-5 sm:gap-8" role="timer" aria-label="Time until date night">
      {cells.map(([label, value]) => (
        <div key={label}>
          <div className="font-display text-5xl tabular-nums text-candle sm:text-6xl">
            {value === null ? "–" : String(value).padStart(2, "0")}
          </div>
          <div className="mt-1 text-sm text-blush-dim">{label}</div>
        </div>
      ))}
    </div>
  );
}
