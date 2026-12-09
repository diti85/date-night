import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  gateway,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { coupleContext, findByShortId, formatInZone, model, safeTimeZone } from "@/lib/ai";
import { fail, guardAi, readJson, zonedToUtc } from "@/lib/api";
import * as data from "@/lib/data";

function instructions(context: string) {
  return `You are the concierge inside Date Night, a private app where a couple keeps the restaurants, bars and cafés they've been to or want to try. Your job is to end the "what should we eat?" back-and-forth.

How to help:
- When they ask where to eat, make a decision: name one place from their saved list, say why in a sentence or two, and offer one alternative at most. Don't hand back a menu of options.
- Use their own ratings, notes and visit history. Avoid somewhere they went in the last 10 days unless they ask for it.
- When they tell you about a place they went to or want to try, save it with savePlace. When they report on a place already saved (a visit, a rating, something to remember), use logVisit or updatePlace. Do it without asking for permission, then say what you saved.
- When they want somewhere new, or ask about a specific place you don't know, use web_search and suggest only places the search actually returned. Mention that hours and bookings are worth double-checking.
- When they settle on a date and time for a date night, call setDateNight.
- Refer to saved places by name, never by id.

Style: warm, brief, decisive — a few sentences, like a friend who knows their taste. Plain text only: no markdown, no bullet symbols, no headings. Reply in the language they write in.

${context}`;
}

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;

  const body = await readJson<{ messages: UIMessage[]; timeZone: string }>(request);
  if (!Array.isArray(body.messages) || body.messages.length === 0) return fail(400, "Say something first.");
  const timeZone = safeTimeZone(body.timeZone);
  const messages = body.messages.slice(-30);
  const places = await data.listPlaces();

  const result = streamText({
    ...model("smart"),
    instructions: instructions(coupleContext(gate.couple, places, timeZone)),
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(6),
    tools: {
      web_search: gateway.tools.perplexitySearch({ maxResults: 6 }),

      savePlace: tool({
        description: "Save a new place to the couple's list.",
        inputSchema: z.object({
          name: z.string(),
          area: z.string().describe("Neighborhood or street; empty string if unknown"),
          tags: z.array(z.string()).describe("1-4 short lowercase tags such as cuisine or occasion"),
          status: z.enum(["visited", "wishlist"]),
          rating: z.number().nullable().describe("0.5-5, only if they gave one"),
          price: z.number().nullable().describe("1-4 dollar signs, only if known"),
          notes: z.string().describe("What to remember; empty string if nothing"),
        }),
        execute: async (input) => {
          const existing = await data.findPlaceByName(input.name);
          if (existing) return { saved: false, reason: "already on the list", name: existing.name, status: existing.status };
          const place = await data.createPlace(input, "concierge");
          return { saved: true, name: place.name, status: place.status };
        },
      }),

      updatePlace: tool({
        description: "Change details of a saved place. Pass null for anything that should stay as it is.",
        inputSchema: z.object({
          id: z.string().describe("The bracketed id of the place"),
          rating: z.number().nullable(),
          price: z.number().nullable(),
          addNote: z.string().nullable().describe("Text to append to the notes"),
          status: z.enum(["visited", "wishlist"]).nullable(),
          tags: z.array(z.string()).nullable(),
        }),
        execute: async (input) => {
          const place = findByShortId(await data.listPlaces(), input.id);
          if (!place) return { updated: false, reason: "no saved place with that id" };
          const updated = await data.updatePlace(place.id, {
            name: place.name,
            area: place.area,
            tags: input.tags ?? place.tags,
            status: input.status ?? place.status,
            rating: input.rating ?? place.rating,
            price: input.price ?? place.price,
            notes: input.addNote ? [place.notes, input.addNote].filter(Boolean).join("\n") : place.notes,
          });
          return { updated: Boolean(updated), name: place.name };
        },
      }),

      logVisit: tool({
        description: "Record that they went to a saved place today. Moves wishlist places to visited.",
        inputSchema: z.object({
          id: z.string().describe("The bracketed id of the place"),
          rating: z.number().nullable().describe("New 0.5-5 rating if they gave one"),
        }),
        execute: async (input) => {
          const place = findByShortId(await data.listPlaces(), input.id);
          if (!place) return { logged: false, reason: "no saved place with that id" };
          const updated = await data.recordVisit(place.id, input.rating);
          return { logged: Boolean(updated), name: place.name, visits: updated?.visits };
        },
      }),

      setDateNight: tool({
        description: "Schedule the next date night.",
        inputSchema: z.object({
          localDateTime: z.string().describe("Their local wall-clock time as YYYY-MM-DDTHH:mm"),
        }),
        execute: async ({ localDateTime }) => {
          const date = zonedToUtc(localDateTime, timeZone);
          if (!date) return { scheduled: false, reason: "could not read that date" };
          if (date.getTime() < Date.now()) return { scheduled: false, reason: "that time is in the past" };
          await data.setNextDate(date.toISOString());
          return { scheduled: true, when: formatInZone(date.toISOString(), timeZone) };
        },
      }),
    },
    onError({ error }) {
      console.error("Concierge stream failed", error);
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
