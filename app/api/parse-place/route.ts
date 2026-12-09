import { generateText, Output } from "ai";
import { z } from "zod";
import { model } from "@/lib/ai";
import { aiFailure, fail, guardAi, readJson } from "@/lib/api";
import { cleanPlaceInput, listPlaces } from "@/lib/data";

const schema = z.object({
  name: z.string().describe("The place's name, or an empty string if none is mentioned"),
  area: z.string().describe("Neighborhood, street or town if mentioned, otherwise empty"),
  tags: z.array(z.string()).describe("1-4 short lowercase tags: cuisine and occasion, e.g. tacos, brunch, date night"),
  status: z.enum(["visited", "wishlist"]).describe("wishlist if they want to go but have not been"),
  rating: z.number().nullable().describe("0.5-5 only if they gave a rating or a clear verdict; otherwise null"),
  price: z.number().nullable().describe("1-4 dollar signs if stated or strongly implied; otherwise null"),
  notes: z.string().describe("What to remember: dishes, tips, who liked what. Keep their voice. Empty if nothing"),
});

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;

  const body = await readJson<{ text: string }>(request);
  const text = String(body.text ?? "").trim().slice(0, 1500);
  if (text.length < 3) return fail(400, "Tell me about the place first.");

  const existingTags = [...new Set((await listPlaces()).flatMap((p) => p.tags))].slice(0, 40);

  try {
    const { output } = await generateText({
      ...model("fast"),
      instructions: `You turn a couple's quick note about a restaurant, bar or café into a tidy record.
Only use what the note says — never invent an address, rating or price.
Reuse these existing tags when they fit: ${existingTags.join(", ") || "(none yet)"}.
The couple lives around ${gate.couple.city || "an unspecified city"}.`,
      output: Output.object({ schema }),
      prompt: text,
    });
    if (!output.name.trim()) return fail(422, "I couldn't find a place name in that. Add the name and try again.");
    return Response.json({ draft: cleanPlaceInput(output) });
  } catch (error) {
    return aiFailure(error);
  }
}
