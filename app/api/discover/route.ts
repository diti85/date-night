import { gateway, generateText, isStepCount, Output } from "ai";
import { z } from "zod";
import { coupleContext, model } from "@/lib/ai";
import { aiFailure, fail, guardAi, readJson } from "@/lib/api";
import { listPlaces } from "@/lib/data";
import type { Suggestion } from "@/lib/types";

const schema = z.object({
  suggestions: z.array(
    z.object({
      name: z.string(),
      area: z.string().describe("Neighborhood only, e.g. Cobble Hill"),
      tags: z.array(z.string()).describe("1-3 short lowercase tags"),
      price: z.number().nullable().describe("1-4 dollar signs if the sources say, otherwise null"),
      why: z.string().describe("Why it fits this couple, grounded in what the search found: two sentences, 40 words at most"),
      sourceUrl: z.string().nullable().describe("The page where you found it"),
    }),
  ),
});

const instructions = `You find new places for a couple to eat, using web search.
Search for real, currently operating restaurants, bars or cafés in their area that fit their taste and their request. Suggest only places that appear in the search results, and never one that is already in their saved list.
Return 3 or 4 suggestions. Explain the fit using their own history ("you rated X highly, this is the same kind of...") where you can. Plain text only, no markdown.`;

export async function POST(request: Request) {
  const gate = await guardAi();
  if ("response" in gate) return gate.response;
  if (!gate.couple.city) return fail(400, "Add your city on the Us page so I know where to look.");

  const body = await readJson<{ ask: string; timeZone: string }>(request);
  const ask = String(body.ask ?? "").slice(0, 300);
  const places = await listPlaces();

  try {
    const { output } = await generateText({
      ...model("smart"),
      instructions,
      tools: { web_search: gateway.tools.perplexitySearch({ maxResults: 8 }) },
      stopWhen: isStepCount(5),
      output: Output.object({ schema }),
      prompt: [
        coupleContext(gate.couple, places, body.timeZone),
        "",
        ask
          ? `What they're looking for: "${ask}"`
          : "Find somewhere new they would love for a date night.",
      ].join("\n"),
    });

    const known = new Set(places.map((p) => p.name.trim().toLowerCase()));
    const suggestions: Suggestion[] = output.suggestions
      .filter((s) => s.name.trim() && !known.has(s.name.trim().toLowerCase()))
      .slice(0, 4)
      .map((s) => ({
        name: s.name.trim(),
        area: s.area.trim(),
        tags: s.tags.map((t) => t.toLowerCase().trim()).filter(Boolean).slice(0, 3),
        price: s.price ? Math.min(4, Math.max(1, Math.round(s.price))) : null,
        why: s.why,
        sourceUrl: s.sourceUrl && /^https?:\/\//.test(s.sourceUrl) ? s.sourceUrl : null,
      }));
    if (suggestions.length === 0) return fail(502, "The search came back empty. Try describing what you want differently.");
    return Response.json({ suggestions });
  } catch (error) {
    return aiFailure(error);
  }
}
