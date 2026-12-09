import { generateText, Output } from "ai";
import { z } from "zod";
import { coupleContext, formatInZone, model } from "@/lib/ai";
import { aiFailure, guardAi, readJson } from "@/lib/api";
import { listPlaces, savePlan } from "@/lib/data";

const schema = z.object({
  title: z.string().describe("A short name for the evening, 2-5 words"),
  summary: z.string().describe("One sentence setting the scene"),
  steps: z
    .array(
      z.object({
        time: z.string().describe("Clock time such as 6:30 PM"),
        title: z.string().describe("What happens, in a few words"),
        detail: z.string().describe("One sentence with specifics, 25 words at most"),
        placeName: z.string().nullable().describe("Exact name of a saved place if this step happens at one, otherwise null"),
      }),
    )
    .describe("3 to 5 steps in order"),
  tip: z.string().describe("One practical tip: booking, what to bring, or a backup if it rains"),
});

const instructions = `You plan date nights for a couple.
Build the evening around their saved places: dinner should be at one of them (favour highly rated spots and wishlist places they haven't tried), and other steps can be simple things near it — a walk, a drink, dessert, something at home.
Only name specific venues that are in their saved list. For anything else, describe the kind of place ("a wine bar nearby") rather than inventing a name.
Keep it realistic for the time and season, honour their preferences, and be specific about what to order when their notes say so.
Plain text only, no markdown.`;

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;

  const body = await readJson<{ vibe: string; timeZone: string }>(request);
  const vibe = String(body.vibe ?? "").slice(0, 300);
  const places = await listPlaces();
  const when = gate.couple.nextDateAt
    ? formatInZone(gate.couple.nextDateAt, body.timeZone)
    : "their next free evening, starting around 6:30 PM";

  try {
    const { output } = await generateText({
      ...model("smart"),
      instructions,
      output: Output.object({ schema }),
      prompt: [
        coupleContext(gate.couple, places, body.timeZone),
        "",
        `Plan the date night for ${when}.`,
        vibe ? `What they want from it: "${vibe}"` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });
    const saved = await savePlan(gate.couple.nextDateAt, output);
    return Response.json({ plan: saved });
  } catch (error) {
    return aiFailure(error);
  }
}
