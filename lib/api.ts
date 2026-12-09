import "server-only";
import { authorize } from "./auth";
import { LIMIT_MESSAGE, withinDailyLimit } from "./ai";
import type { Couple } from "./types";

export function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Shared gate for every AI endpoint: signed in, and under today's request cap. */
export async function guardAi(): Promise<{ couple: Couple } | { response: Response }> {
  const couple = await authorize();
  if (!couple) return { response: fail(401, "You're signed out. Reload and enter your passcode.") };
  if (!(await withinDailyLimit())) return { response: fail(429, LIMIT_MESSAGE) };
  return { couple };
}

export async function readJson<T>(request: Request): Promise<Partial<T>> {
  try {
    return (await request.json()) as Partial<T>;
  } catch {
    return {};
  }
}

export function aiFailure(error: unknown) {
  console.error("AI request failed", error);
  return fail(502, "The AI didn't answer that time. Try again in a moment.");
}

/** Converts a wall-clock time such as 2026-11-14T19:30 in a time zone to an instant. */
export function zonedToUtc(local: string, timeZone: string): Date | null {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return null;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const first = wall - zoneOffset(wall, timeZone);
  const second = wall - zoneOffset(first, timeZone);
  const result = new Date(second);
  return Number.isNaN(result.getTime()) ? null : result;
}

function zoneOffset(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(instant / 1000) * 1000;
}
