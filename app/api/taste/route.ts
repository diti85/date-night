import { generateText } from "ai";
import { coupleContext, model } from "@/lib/ai";
import { aiFailure, fail, guardAi, readJson } from "@/lib/api";
import { listPlaces, saveTasteProfile } from "@/lib/data";

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;

  const body = await readJson<{ timeZone: string }>(request);
  const places = await listPlaces();
  if (places.length < 3) return fail(400, "Save at least 3 places and I'll have enough to go on.");

  try {
    const { text } = await generateText({
      ...model("smart"),
      instructions: `You write a short taste profile for a couple based on the places they've saved, how they rated them and what they wrote.
Two or three sentences, 60 words at most, addressed to them as "you two". Name the real patterns: what they keep going back to, what they praise or complain about, and one thing missing from their list. Be specific and a little playful. Plain text only, no markdown, no lists.`,
      prompt: coupleContext({ ...gate.couple, tasteProfile: null }, places, body.timeZone),
    });
    const profile = text.trim().slice(0, 1200);
    await saveTasteProfile(profile);
    return Response.json({ profile });
  } catch (error) {
    return aiFailure(error);
  }
}
