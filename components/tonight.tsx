"use client";

import Link from "next/link";
import { useState } from "react";
import { recordVisitAction } from "@/app/actions";
import { errorMessage, postJson } from "@/lib/client";
import { mapsUrl, MOODS, priceLabel, type Pick } from "@/lib/types";
import { Notice, Stars, Thinking } from "./bits";

export function Tonight({ city, placeCount }: { city: string; placeCount: number }) {
  const [moods, setMoods] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [pick, setPick] = useState<Pick | null>(null);
  const [passed, setPassed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [going, setGoing] = useState<"idle" | "saving" | "saved">("idle");

  function toggleMood(mood: string) {
    setMoods((current) => (current.includes(mood) ? current.filter((m) => m !== mood) : [...current, mood]));
  }

  async function choose(excludeIds: string[]) {
    setBusy(true);
    setError(null);
    setGoing("idle");
    try {
      setPick(await postJson<Pick>("/api/pick", { moods, note, excludeIds }));
      setPassed(excludeIds);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirmGoing() {
    if (!pick) return;
    setGoing("saving");
    const result = await recordVisitAction(pick.place.id);
    if (result.error) {
      setError(result.error);
      setGoing("idle");
    } else {
      setGoing("saved");
    }
  }

  const triedEverything = pick !== null && passed.length + 1 >= placeCount;

  return (
    <div className="mt-7">
      <fieldset>
        <legend className="text-blush-dim">Pick a mood, or don&apos;t.</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {MOODS.map((mood) => (
            <button
              key={mood}
              type="button"
              className="chip"
              aria-pressed={moods.includes(mood)}
              onClick={() => toggleMood(mood)}
            >
              {mood}
            </button>
          ))}
        </div>
      </fieldset>

      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          choose([]);
        }}
      >
        <label className="sr-only" htmlFor="note">
          Anything else to consider
        </label>
        <input
          id="note"
          className="field"
          placeholder="Anything else? “Somewhere close, I'm starving”"
          value={note}
          maxLength={300}
          onChange={(event) => setNote(event.target.value)}
        />
        <button type="submit" className="btn btn-primary shrink-0" disabled={busy}>
          {pick ? "Pick again" : "Pick for us"}
        </button>
      </form>

      <div className="mt-8" aria-live="polite">
        {error ? <Notice tone="error">{error}</Notice> : null}

        {busy ? (
          <div className="ticket px-6 py-10 text-center text-ink-soft">
            <Thinking label={`Reading through your ${placeCount} ${placeCount === 1 ? "place" : "places"}`} />
          </div>
        ) : pick ? (
          <article key={pick.place.id} className="ticket ticket-in">
            <div className="px-6 pt-6 pb-5 sm:px-8">
              <p className="text-ink-soft">Tonight you&apos;re going to</p>
              <h2 className="mt-1 text-4xl sm:text-5xl">{pick.place.name}</h2>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
                {pick.place.area ? <span>{pick.place.area}</span> : null}
                {pick.place.price ? <span>{priceLabel(pick.place.price)}</span> : null}
                <Stars value={pick.place.rating} />
                {pick.place.status === "wishlist" ? (
                  <span className="rounded-full bg-pistachio px-2.5 py-0.5 text-sm font-medium text-ink">
                    First time
                  </span>
                ) : null}
              </p>
            </div>

            <div className="ticket-tear" />

            <div className="px-6 pt-5 pb-6 sm:px-8">
              <p className="text-lg font-semibold">{pick.headline}</p>
              <p className="mt-2">{pick.why}</p>
              {pick.order ? (
                <p className="mt-3">
                  <span className="font-semibold">Order:</span> {pick.order}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-2.5">
                {going === "saved" ? (
                  <p className="flex min-h-11 items-center font-semibold" role="status">
                    Logged as a visit. Enjoy, you two.
                  </p>
                ) : (
                  <button type="button" className="btn btn-ink" onClick={confirmGoing} disabled={going === "saving"}>
                    {going === "saving" ? "Logging…" : "We’re going"}
                  </button>
                )}
                {going !== "saved" && !triedEverything ? (
                  <button
                    type="button"
                    className="btn btn-paper"
                    onClick={() => choose([...passed, pick.place.id])}
                  >
                    Not feeling it
                  </button>
                ) : null}
                <a
                  className="btn btn-paper"
                  href={mapsUrl(pick.place, city)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Maps
                </a>
              </div>

              {pick.runnerUp && going !== "saved" ? (
                <p className="mt-6 border-t border-ink/15 pt-4 text-ink-soft">
                  <span className="font-semibold text-ink">Second choice: {pick.runnerUp.place.name}.</span>{" "}
                  {pick.runnerUp.why}
                </p>
              ) : null}
            </div>
          </article>
        ) : (
          <p className="text-blush-dim">
            I&apos;ll choose one of your {placeCount} saved {placeCount === 1 ? "place" : "places"} and tell you why.
            Want to talk it through instead?{" "}
            <Link href="/ask" className="text-blush underline underline-offset-4">
              Ask the concierge
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
