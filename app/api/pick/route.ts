import { generateText, Output } from "ai";
import { z } from "zod";
import { coupleContext, findByShortId, model } from "@/lib/ai";
import { aiFailure, fail, guardAi, readJson } from "@/lib/api";
import { listPlaces } from "@/lib/data";
import type { Pick } from "@/lib/types";

const schema = z.object({
  pickId: z.string().describe("The bracketed id of the chosen place"),
  headline: z.string().describe("Up to 8 words on why tonight is the night for this place"),
  why: z.string().describe("Two warm, specific sentences addressed to the couple, 45 words at most"),
  order: z.string().nullable().describe("What to order in one short sentence, only if their notes support it"),
  runnerUpId: z.string().nullable().describe("The bracketed id of a second choice, if there is a good one"),
  runnerUpWhy: z.string().nullable().describe("One sentence on the runner-up"),
});

const instructions = `You settle the "what should we eat tonight?" question for a couple.
Choose exactly one place from their saved list. Weigh the mood they picked, their own ratings and notes, price, and how recently they went — avoid somewhere they visited in the last 10 days unless the mood clearly calls for it. Wishlist places suit adventurous or celebratory moods. Honour their dietary notes.
If the mood includes "I'm not hungry", treat it as the running joke it is: someone always ends up hungry, so pick somewhere with good things to share or snack on, and feel free to tease them gently about it.
You do not know opening hours or wait times, so never claim a place is open.
Write to the two of them directly, warmly and concretely, using details from their notes. Plain text only, no markdown.`;

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;

  const body = await readJson<{ moods: string[]; note: string; excludeIds: string[]; timeZone: string }>(request);
  const moods = (body.moods ?? []).map(String).slice(0, 8);
  const note = String(body.note ?? "").slice(0, 300);
  const exclude = new Set((body.excludeIds ?? []).map(String));

  const places = await listPlaces();
  if (places.length === 0) return fail(400, "Save a few places first, then I can pick one.");
  const candidates = places.filter((p) => !exclude.has(p.id));
  const pool = candidates.length > 0 ? candidates : places;

  try {
    const { output } = await generateText({
      ...model("smart"),
      instructions,
      output: Output.object({ schema }),
      prompt: [
        coupleContext(gate.couple, pool, body.timeZone),
        "",
        moods.length ? `Tonight's mood: ${moods.join(", ")}.` : "They didn't pick a mood — surprise them.",
        note ? `They added: "${note}"` : "",
        exclude.size ? "They already passed on some options, so those are not in the list above." : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });

    const place = findByShortId(pool, output.pickId) ?? pool[Math.floor(Math.random() * pool.length)];
    const runnerUp = findByShortId(pool, output.runnerUpId);
    const pick: Pick = {
      place,
      headline: output.headline,
      why: output.why,
      order: output.order,
      runnerUp:
        runnerUp && runnerUp.id !== place.id
          ? { place: runnerUp, why: output.runnerUpWhy ?? "" }
          : null,
    };
    return Response.json(pick);
  } catch (error) {
    return aiFailure(error);
  }
}
