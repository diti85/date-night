"use client";

import { useEffect, useRef, useState } from "react";
import { deletePlaceAction, recordVisitAction, savePlaceAction } from "@/app/actions";
import type { Place, PlaceInput } from "@/lib/types";

export type EditorTarget =
  | { mode: "new"; draft?: Partial<PlaceInput>; source?: string }
  | { mode: "edit"; place: Place };

const EMPTY: PlaceInput = { name: "", area: "", tags: [], status: "visited", rating: null, price: null, notes: "" };

function initial(target: EditorTarget): PlaceInput {
  if (target.mode === "edit") {
    const { name, area, tags, status, rating, price, notes } = target.place;
    return { name, area, tags, status, rating, price, notes };
  }
  return { ...EMPTY, ...target.draft };
}

export function PlaceEditor({
  target,
  knownTags,
  onClose,
}: {
  target: EditorTarget;
  knownTags: string[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<PlaceInput>(() => initial(target));
  const [tagText, setTagText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const editing = target.mode === "edit" ? target.place : null;

  function set<K extends keyof PlaceInput>(key: K, value: PlaceInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addTags(text: string) {
    const fresh = text
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);
    if (fresh.length) set("tags", [...new Set([...form.tags, ...fresh])].slice(0, 8));
    setTagText("");
  }

  async function run(task: () => Promise<{ error?: string }>) {
    setBusy(true);
    setError(null);
    const result = await task();
    setBusy(false);
    if (result.error) setError(result.error);
    else onClose();
  }

  const suggestions = knownTags.filter((tag) => !form.tags.includes(tag)).slice(0, 10);

  return (
    <dialog ref={dialogRef} className="sheet" onClose={onClose} aria-labelledby="editor-title">
      <form
        className="p-6 sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          const pending = tagText.trim()
            ? [...new Set([...form.tags, ...tagText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)])]
            : form.tags;
          run(() =>
            savePlaceAction(
              editing?.id ?? null,
              { ...form, tags: pending },
              target.mode === "new" ? target.source : undefined,
            ),
          );
        }}
      >
        <h2 id="editor-title" className="text-3xl">
          {editing ? editing.name : "Add a place"}
        </h2>

        <div className="mt-5 grid gap-4">
          <div>
            <label className="label" htmlFor="place-name">
              Name
            </label>
            <input
              id="place-name"
              className="field field-paper"
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="place-area">
              Where is it?
            </label>
            <input
              id="place-area"
              className="field field-paper"
              placeholder="Neighborhood or street"
              maxLength={160}
              value={form.area}
              onChange={(event) => set("area", event.target.value)}
            />
          </div>

          <fieldset>
            <legend className="label">Have you been?</legend>
            <div className="flex gap-2" role="radiogroup">
              {(
                [
                  ["visited", "We’ve been"],
                  ["wishlist", "Want to try"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.status === value}
                  className="chip chip-paper"
                  onClick={() => set("status", value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {form.status === "visited" ? (
            <fieldset>
              <legend className="label">How was it?</legend>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                    aria-pressed={(form.rating ?? 0) >= star}
                    className={`h-11 w-10 text-3xl leading-none ${
                      (form.rating ?? 0) >= star ? "text-candle-deep" : "text-ink/25"
                    }`}
                    onClick={() => set("rating", form.rating === star ? null : star)}
                  >
                    ★
                  </button>
                ))}
                <span className="ml-2 text-sm text-ink-soft">
                  {form.rating ? `${form.rating} of 5` : "Not rated"}
                </span>
              </div>
            </fieldset>
          ) : null}

          <fieldset>
            <legend className="label">Price</legend>
            <div className="flex gap-2" role="radiogroup">
              {[1, 2, 3, 4].map((price) => (
                <button
                  key={price}
                  type="button"
                  role="radio"
                  aria-checked={form.price === price}
                  aria-label={`${price} of 4 dollar signs`}
                  className="chip chip-paper"
                  onClick={() => set("price", form.price === price ? null : price)}
                >
                  {"$".repeat(price)}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="label" htmlFor="place-tags">
              Tags
            </label>
            {form.tags.length ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {form.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="rounded-full bg-ink px-3 py-1 text-sm text-paper"
                    aria-label={`Remove tag ${tag}`}
                    onClick={() => set("tags", form.tags.filter((t) => t !== tag))}
                  >
                    {tag} ×
                  </button>
                ))}
              </div>
            ) : null}
            <input
              id="place-tags"
              className="field field-paper"
              placeholder="tacos, brunch, date night"
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              onBlur={() => addTags(tagText)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  addTags(tagText);
                }
              }}
            />
            {suggestions.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="rounded-full border border-ink/25 px-3 py-1 text-sm hover:border-ink"
                    onClick={() => set("tags", [...form.tags, tag].slice(0, 8))}
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <label className="label" htmlFor="place-notes">
              Notes for next time
            </label>
            <textarea
              id="place-notes"
              className="field field-paper"
              rows={3}
              maxLength={2000}
              placeholder="What to order, where to sit, what to skip"
              value={form.notes}
              onChange={(event) => set("notes", event.target.value)}
            />
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-4 rounded-xl bg-ink px-3.5 py-2.5 text-sm text-candle">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button type="submit" className="btn btn-ink" disabled={busy}>
            {busy ? "Saving…" : "Save place"}
          </button>
          <button type="button" className="btn btn-paper" onClick={onClose}>
            Cancel
          </button>
          {editing ? (
            <button
              type="button"
              className="btn btn-paper"
              disabled={busy}
              onClick={() => run(() => recordVisitAction(editing.id, form.rating))}
            >
              We went today
            </button>
          ) : null}
        </div>

        {editing ? (
          <div className="mt-5 border-t border-ink/15 pt-4 text-sm">
            {confirmDelete ? (
              <p className="flex flex-wrap items-center gap-3">
                Delete {editing.name} for good?
                <button
                  type="button"
                  className="font-semibold underline underline-offset-4"
                  disabled={busy}
                  onClick={() => run(() => deletePlaceAction(editing.id))}
                >
                  Yes, delete it
                </button>
                <button type="button" className="underline underline-offset-4" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
              </p>
            ) : (
              <button
                type="button"
                className="text-ink-soft underline underline-offset-4 hover:text-ink"
                onClick={() => setConfirmDelete(true)}
              >
                Delete this place
              </button>
            )}
          </div>
        ) : null}
      </form>
    </dialog>
  );
}
