"use client";

import { useMemo, useState } from "react";
import { savePlaceAction } from "@/app/actions";
import { errorMessage, postJson } from "@/lib/client";
import { mapsUrl, priceLabel, type Place, type PlaceInput, type Suggestion } from "@/lib/types";
import { Notice, Stars, Thinking } from "./bits";
import { PlaceEditor, type EditorTarget } from "./place-editor";

type StatusFilter = "all" | "visited" | "wishlist";

export function PlacesBoard({ places, city }: { places: Place[]; city: string }) {
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [quickText, setQuickText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const place of places) for (const t of place.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [places]);

  const visible = places.filter((place) => {
    if (status !== "all" && place.status !== status) return false;
    if (tag && !place.tags.includes(tag)) return false;
    if (query) {
      const haystack = `${place.name} ${place.area} ${place.tags.join(" ")} ${place.notes}`.toLowerCase();
      if (!haystack.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  function open(target: EditorTarget) {
    setEditorKey((key) => key + 1);
    setEditor(target);
  }

  async function quickAdd() {
    setParsing(true);
    setParseError(null);
    try {
      const { draft } = await postJson<{ draft: PlaceInput }>("/api/parse-place", { text: quickText });
      setQuickText("");
      open({ mode: "new", draft, source: "ai" });
    } catch (e) {
      setParseError(errorMessage(e));
    } finally {
      setParsing(false);
    }
  }

  const counts = {
    all: places.length,
    visited: places.filter((p) => p.status === "visited").length,
    wishlist: places.filter((p) => p.status === "wishlist").length,
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-5xl sm:text-6xl">Our places</h1>

      <section className="mt-6 rounded-2xl bg-velvet-raised p-5" aria-labelledby="quick-add">
        <h2 id="quick-add" className="text-2xl">
          Add a place
        </h2>
        <p className="mt-1 text-blush-dim">Describe it the way you&apos;d text it. I&apos;ll fill in the details.</p>
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (quickText.trim()) quickAdd();
          }}
        >
          <label htmlFor="quick-text" className="sr-only">
            Describe a place
          </label>
          <textarea
            id="quick-text"
            className="field"
            rows={2}
            maxLength={1500}
            placeholder="“Lucali in Carroll Gardens — best pizza we've had, go early, 5 stars”"
            value={quickText}
            onChange={(event) => setQuickText(event.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button type="submit" className="btn btn-primary" disabled={parsing || !quickText.trim()}>
              {parsing ? <Thinking label="Reading" /> : "Add with AI"}
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => open({ mode: "new" })}>
              Fill it in myself
            </button>
          </div>
          {parseError ? (
            <div className="mt-3">
              <Notice tone="error">{parseError}</Notice>
            </div>
          ) : null}
        </form>
      </section>

      {places.length > 0 ? (
        <section className="mt-8" aria-label="Saved places">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "All"],
                ["visited", "Been there"],
                ["wishlist", "Want to try"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="chip"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {label} <span className="ml-1.5 opacity-60">{counts[value]}</span>
              </button>
            ))}
            <label htmlFor="search" className="sr-only">
              Search places
            </label>
            <input
              id="search"
              type="search"
              className="field max-w-56 !min-h-10 !rounded-full !py-1.5"
              placeholder="Search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.slice(0, 14).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tag === t}
                  className={`rounded-full px-3 py-1 text-sm ${
                    tag === t ? "bg-candle text-ink" : "bg-velvet-deep text-blush-dim hover:text-blush"
                  }`}
                  onClick={() => setTag(tag === t ? null : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          ) : null}

          {visible.length === 0 ? (
            <p className="mt-8 text-blush-dim">
              Nothing matches those filters.{" "}
              <button
                type="button"
                className="text-blush underline underline-offset-4"
                onClick={() => {
                  setStatus("all");
                  setTag(null);
                  setQuery("");
                }}
              >
                Show everything
              </button>
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-velvet-line border-y border-velvet-line">
              {visible.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    className="block w-full py-4 text-left hover:bg-velvet-raised/40"
                    onClick={() => open({ mode: "edit", place })}
                    aria-label={`Edit ${place.name}`}
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-2xl">{place.name}</h3>
                      {place.status === "wishlist" ? (
                        <span className="shrink-0 rounded-full bg-pistachio px-2.5 py-0.5 text-sm font-medium text-ink">
                          Want to try
                        </span>
                      ) : (
                        <Stars value={place.rating} className="shrink-0 text-lg [&>span]:text-candle" />
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-blush-dim">
                      {place.area ? <span>{place.area}</span> : null}
                      {place.price ? <span>{priceLabel(place.price)}</span> : null}
                      {place.tags.length ? <span>{place.tags.join(", ")}</span> : null}
                      {place.visits > 1 ? <span>{place.visits} visits</span> : null}
                    </p>
                    {place.notes ? <p className="mt-1.5 line-clamp-2">{place.notes}</p> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className="mt-8 text-blush-dim">
          Nothing saved yet. Start with the three places you two go back to most.
        </p>
      )}

      <Discover city={city} />

      {editor ? (
        <PlaceEditor key={editorKey} target={editor} knownTags={tags} onClose={() => setEditor(null)} />
      ) : null}
    </div>
  );
}

function Discover({ city }: { city: string }) {
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [added, setAdded] = useState<Record<string, "saving" | "saved">>({});

  async function search() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<{ suggestions: Suggestion[] }>("/api/discover", { ask });
      setSuggestions(result.suggestions);
      setAdded({});
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function addToWishlist(s: Suggestion) {
    setAdded((current) => ({ ...current, [s.name]: "saving" }));
    const result = await savePlaceAction(
      null,
      { name: s.name, area: s.area, tags: s.tags, status: "wishlist", rating: null, price: s.price, notes: s.why },
      "discover",
    );
    if (result.error) {
      setError(result.error);
      setAdded((current) => Object.fromEntries(Object.entries(current).filter(([name]) => name !== s.name)));
    } else {
      setAdded((current) => ({ ...current, [s.name]: "saved" }));
    }
  }

  return (
    <section id="discover" className="mt-12" aria-labelledby="discover-title">
      <h2 id="discover-title" className="text-3xl">
        Find somewhere new
      </h2>
      <p className="mt-1 text-blush-dim">
        {city
          ? `I'll search the web for places around ${city} that fit what you two like.`
          : "Add your city on the Us page and I'll search the web for places you'd like."}
      </p>
      <form
        className="mt-3 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <label htmlFor="discover-ask" className="sr-only">
          What are you looking for
        </label>
        <input
          id="discover-ask"
          className="field"
          placeholder="Optional: “a cozy wine bar”, “ramen open late”"
          maxLength={300}
          value={ask}
          onChange={(event) => setAsk(event.target.value)}
        />
        <button type="submit" className="btn btn-quiet shrink-0" disabled={busy || !city}>
          {busy ? <Thinking label="Searching" /> : "Search"}
        </button>
      </form>

      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}

      {suggestions ? (
        <ul className="mt-5 grid gap-3">
          {suggestions.map((s) => (
            <li key={s.name} className="rounded-2xl bg-velvet-raised p-5">
              <h3 className="text-2xl">{s.name}</h3>
              <p className="mt-1 flex flex-wrap gap-x-3 text-blush-dim">
                {s.area ? <span>{s.area}</span> : null}
                {s.price ? <span>{priceLabel(s.price)}</span> : null}
                {s.tags.length ? <span>{s.tags.join(", ")}</span> : null}
              </p>
              <p className="mt-2">{s.why}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {added[s.name] === "saved" ? (
                  <span className="flex min-h-9 items-center text-sm font-semibold text-pistachio" role="status">
                    ✓ Added to your wishlist
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    disabled={added[s.name] === "saving"}
                    onClick={() => addToWishlist(s)}
                  >
                    {added[s.name] === "saving" ? "Adding…" : "Add to wishlist"}
                  </button>
                )}
                <a className="btn btn-quiet btn-small" href={mapsUrl(s, city)} target="_blank" rel="noreferrer">
                  Open in Maps
                </a>
                {s.sourceUrl ? (
                  <a
                    className="text-sm text-blush-dim underline underline-offset-4 hover:text-blush"
                    href={s.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Where I found it
                  </a>
                ) : null}
              </div>
            </li>
          ))}
          <li className="text-sm text-blush-dim">
            These come from a live web search. Check hours and book before you go.
          </li>
        </ul>
      ) : null}
    </section>
  );
}
