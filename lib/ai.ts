import "server-only";
import { sql } from "./db";
import type { Couple, Place } from "./types";
import { priceLabel } from "./types";

/**
 * Models are addressed through Vercel AI Gateway. The first choice is Claude;
 * if the team's gateway credits don't cover it, the gateway falls back to the
 * next model in the list automatically.
 */
const MODELS = {
  smart: {
    model: process.env.AI_MODEL_SMART ?? "anthropic/claude-sonnet-5.5",
    fallbacks: (process.env.AI_MODEL_SMART_FALLBACKS ?? "openai/gpt-5.2").split(","),
  },
  fast: {
    model: process.env.AI_MODEL_FAST ?? "anthropic/claude-haiku-5.5",
    fallbacks: (process.env.AI_MODEL_FAST_FALLBACKS ?? "openai/gpt-4.1-mini").split(","),
  },
};

export function model(kind: keyof typeof MODELS) {
  const { model, fallbacks } = MODELS[kind];
  return {
    model,
    providerOptions: { gateway: { models: fallbacks.map((m) => m.trim()).filter(Boolean) } },
  };
}

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 200);

/** Counts an AI request against today's cap. Returns false once the cap is reached. */
export async function withinDailyLimit() {
  const rows = await sql`
    insert into ai_usage (day, calls) values (current_date, 1)
    on conflict (day) do update set calls = ai_usage.calls + 1
    returning calls`;
  return (rows[0].calls as number) <= DAILY_LIMIT;
}

export const LIMIT_MESSAGE =
  "Today's AI limit is used up. It resets at midnight UTC — your saved places still work.";

/** Short, stable handle for a place that a model can echo back reliably. */
export function shortId(place: Place) {
  return place.id.slice(0, 8);
}

export function findByShortId(places: Place[], id: string | null | undefined) {
  if (!id) return undefined;
  const wanted = id.trim().toLowerCase();
  return places.find((p) => p.id === wanted || shortId(p) === wanted);
}

function placeLine(place: Place) {
  const parts = [
    `[${shortId(place)}] ${place.name}`,
    place.area || null,
    place.tags.length ? place.tags.join(", ") : null,
    priceLabel(place.price) || null,
    place.status === "wishlist"
      ? "WISHLIST (never been)"
      : `visited ${place.visits}x${place.lastVisited ? `, last ${place.lastVisited}` : ""}`,
    place.rating ? `rated ${place.rating}/5` : null,
    place.notes ? `notes: ${place.notes.replace(/\s+/g, " ").slice(0, 300)}` : null,
  ];
  return parts.filter(Boolean).join(" | ");
}

export function describeNow(timeZone: string | undefined) {
  const zone = safeTimeZone(timeZone);
  const now = new Date();
  const text = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(now);
  return `${text} (${zone})`;
}

export function safeTimeZone(timeZone: string | undefined) {
  if (!timeZone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

export function formatInZone(iso: string, timeZone: string | undefined) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: safeTimeZone(timeZone),
  }).format(new Date(iso));
}

/** Everything the model should know about this couple, as plain text. */
export function coupleContext(couple: Couple, places: Place[], timeZone?: string) {
  const lines = [
    `The couple: ${couple.nameA} and ${couple.nameB}.`,
    couple.city ? `They live in / usually eat around: ${couple.city}.` : null,
    couple.preferences ? `Their preferences and dietary notes: ${couple.preferences}` : null,
    couple.tasteProfile ? `Taste profile: ${couple.tasteProfile}` : null,
    `Current local time: ${describeNow(timeZone)}.`,
    couple.nextDateAt
      ? `Next date night is set for ${formatInZone(couple.nextDateAt, timeZone)}.`
      : "No next date night is scheduled.",
    "",
    places.length
      ? `Their saved places (${places.length}):\n${places.map(placeLine).join("\n")}`
      : "They have not saved any places yet.",
  ];
  return lines.filter((line) => line !== null).join("\n");
}
