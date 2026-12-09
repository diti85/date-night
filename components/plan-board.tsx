"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deletePlanAction, setDateAction } from "@/app/actions";
import { errorMessage, postJson } from "@/lib/client";
import type { SavedPlan } from "@/lib/types";
import { Notice, Thinking } from "./bits";
import { CountdownClock, LocalTime } from "./countdown";

/** Formats an instant for a datetime-local input in the browser's own time zone. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PlanBoard({
  upcoming,
  plan: initialPlan,
  placeCount,
}: {
  /** The next date night, already checked on the server to be in the future. */
  upcoming: string | null;
  plan: SavedPlan | null;
  placeCount: number;
}) {
  const router = useRouter();

  const [editingDate, setEditingDate] = useState(!upcoming);
  const [dateValue, setDateValue] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [savingDate, setSavingDate] = useState(false);

  const [vibe, setVibe] = useState("");
  const [plan, setPlan] = useState<SavedPlan | null>(initialPlan);
  const [planning, setPlanning] = useState(false);
  // Only a plan made in this visit gets the arrival animation.
  const [fresh, setFresh] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  async function saveDate(iso: string | null) {
    setSavingDate(true);
    setDateError(null);
    const result = await setDateAction(iso);
    setSavingDate(false);
    if (result.error) {
      setDateError(result.error);
    } else {
      setEditingDate(iso === null);
      if (iso === null) setDateValue("");
      router.refresh();
    }
  }

  async function makePlan() {
    setPlanning(true);
    setPlanError(null);
    try {
      const result = await postJson<{ plan: SavedPlan }>("/api/plan", { vibe });
      setPlan(result.plan);
      setFresh(true);
    } catch (e) {
      setPlanError(errorMessage(e));
    } finally {
      setPlanning(false);
    }
  }

  async function removePlan() {
    if (!plan) return;
    const result = await deletePlanAction(plan.id);
    if (result.error) setPlanError(result.error);
    else setPlan(null);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-5xl sm:text-6xl">Next date night</h1>

      <section className="mt-6" aria-label="Date and countdown">
        {upcoming && !editingDate ? (
          <>
            <p className="text-xl text-blush-dim">
              <LocalTime iso={upcoming} />
            </p>
            <div className="mt-5">
              <CountdownClock iso={upcoming} />
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => {
                  setDateValue(toLocalInput(upcoming));
                  setEditingDate(true);
                }}
              >
                Change the date
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-small"
                disabled={savingDate}
                onClick={() => saveDate(null)}
              >
                Clear it
              </button>
            </div>
          </>
        ) : (
          <form
            className="max-w-md"
            onSubmit={(event) => {
              event.preventDefault();
              if (!dateValue) {
                setDateError("Pick a date and time first.");
                return;
              }
              saveDate(new Date(dateValue).toISOString());
            }}
          >
            <label className="label" htmlFor="date-night">
              When is it?
            </label>
            <input
              id="date-night"
              type="datetime-local"
              className="field"
              value={dateValue}
              onChange={(event) => setDateValue(event.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="submit" className="btn btn-primary" disabled={savingDate}>
                {savingDate ? "Saving…" : "Set date night"}
              </button>
              {upcoming ? (
                <button type="button" className="btn btn-quiet" onClick={() => setEditingDate(false)}>
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        )}
        {dateError ? (
          <div className="mt-3 max-w-md">
            <Notice tone="error">{dateError}</Notice>
          </div>
        ) : null}
      </section>

      <section className="mt-12" aria-labelledby="plan-title">
        <h2 id="plan-title" className="text-3xl">
          Plan the evening
        </h2>
        <p className="mt-1 text-blush-dim">
          {placeCount > 0
            ? "I'll build the night around your saved places — dinner, and what happens before and after."
            : "Save a few places first so I have somewhere to send you."}
        </p>
        <form
          className="mt-3 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            makePlan();
          }}
        >
          <label htmlFor="vibe" className="sr-only">
            What kind of night
          </label>
          <input
            id="vibe"
            className="field"
            placeholder="Optional: “low-key, we're tired”, “it's our anniversary”"
            maxLength={300}
            value={vibe}
            onChange={(event) => setVibe(event.target.value)}
          />
          <button type="submit" className="btn btn-primary shrink-0" disabled={planning || placeCount === 0}>
            {plan ? "Plan it again" : "Plan it"}
          </button>
        </form>

        <div className="mt-6" aria-live="polite">
          {planError ? <Notice tone="error">{planError}</Notice> : null}

          {planning ? (
            <div className="ticket px-6 py-10 text-center text-ink-soft">
              <Thinking label="Putting the evening together" />
            </div>
          ) : plan ? (
            <article key={plan.id} className={fresh ? "ticket ticket-in" : "ticket"}>
              <div className="px-6 pt-6 pb-5 sm:px-8">
                {plan.dateAt ? (
                  <p className="text-ink-soft">
                    <LocalTime iso={plan.dateAt} />
                  </p>
                ) : null}
                <h3 className="mt-1 text-4xl">{plan.plan.title}</h3>
                <p className="mt-3">{plan.plan.summary}</p>
              </div>
              <div className="ticket-tear" />
              <ol className="px-6 pt-5 sm:px-8">
                {plan.plan.steps.map((step, index) => (
                  <li key={index} className="pb-5 sm:grid sm:grid-cols-[5.5rem_1fr] sm:gap-x-3">
                    <span className="text-sm font-semibold tabular-nums text-ink-soft sm:pt-0.5 sm:text-base sm:text-ink">
                      {step.time}
                    </span>
                    <div>
                      <p className="font-semibold">
                        {step.title}
                        {step.placeName ? <span className="font-normal text-ink-soft"> at {step.placeName}</span> : null}
                      </p>
                      <p className="mt-0.5 text-ink-soft">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="border-t border-ink/15 px-6 pt-4 pb-6 sm:px-8">
                <p>
                  <span className="font-semibold">One tip:</span> {plan.plan.tip}
                </p>
                <button
                  type="button"
                  className="mt-4 text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
                  onClick={removePlan}
                >
                  Delete this plan
                </button>
              </div>
            </article>
          ) : null}
        </div>
      </section>
    </div>
  );
}
