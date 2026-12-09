"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { changePasscodeAction, logoutAction, updateProfileAction, type FormState } from "@/app/actions";
import { errorMessage, postJson } from "@/lib/client";
import type { Couple } from "@/lib/types";
import { Notice, Thinking } from "./bits";

const START: FormState = {};

export function ProfileForm({ couple }: { couple: Couple }) {
  const [state, action, pending] = useActionState(updateProfileAction, START);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="nameA">
            Your name
          </label>
          <input id="nameA" name="nameA" className="field" required maxLength={40} defaultValue={couple.nameA} />
        </div>
        <div>
          <label className="label" htmlFor="nameB">
            Your partner&apos;s name
          </label>
          <input id="nameB" name="nameB" className="field" required maxLength={40} defaultValue={couple.nameB} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="city">
          Where do you usually eat?
        </label>
        <input
          id="city"
          name="city"
          className="field"
          maxLength={80}
          placeholder="City or neighborhood, e.g. Brooklyn, NY"
          defaultValue={couple.city}
        />
      </div>
      <div>
        <label className="label" htmlFor="preferences">
          Anything I should always keep in mind?
        </label>
        <textarea
          id="preferences"
          name="preferences"
          className="field"
          rows={3}
          maxLength={1000}
          placeholder="Allergies, diets, dislikes, budget. “She hates cilantro, I don't eat pork, weeknights under $60.”"
          defaultValue={couple.preferences}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {state.ok ? (
          <span role="status" className="text-sm font-semibold text-pistachio">
            ✓ {state.ok}
          </span>
        ) : null}
      </div>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
    </form>
  );
}

export function TasteProfile({
  profile: initial,
  placeCount,
}: {
  profile: string | null;
  placeCount: number;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<{ profile: string }>("/api/taste");
      setProfile(result.profile);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {profile ? (
        <p className="max-w-[60ch] text-lg">{profile}</p>
      ) : (
        <p className="text-blush-dim">
          {placeCount >= 3
            ? "I can read through your places and describe what you two actually like. It also sharpens every pick."
            : `Save ${3 - placeCount} more ${3 - placeCount === 1 ? "place" : "places"} and I can describe what you two actually like.`}
        </p>
      )}
      <button type="button" className="btn btn-quiet mt-4" disabled={busy || placeCount < 3} onClick={write}>
        {busy ? <Thinking label="Reading your list" /> : profile ? "Rewrite it" : "Write our taste profile"}
      </button>
      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
    </div>
  );
}

export function PasscodeForm() {
  const [state, action, pending] = useActionState(changePasscodeAction, START);
  return (
    <form action={action} className="grid max-w-md gap-4">
      <div>
        <label className="label" htmlFor="current">
          Current passcode
        </label>
        <input
          id="current"
          name="current"
          type="password"
          className="field"
          required
          autoComplete="current-password"
        />
      </div>
      <div>
        <label className="label" htmlFor="next">
          New passcode
        </label>
        <input
          id="next"
          name="next"
          type="password"
          className="field"
          required
          minLength={4}
          autoComplete="new-password"
        />
      </div>
      <div>
        <button type="submit" className="btn btn-quiet" disabled={pending}>
          {pending ? "Changing…" : "Change passcode"}
        </button>
      </div>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.ok ? <Notice tone="ok">{state.ok}</Notice> : null}
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="btn btn-quiet">
        Sign out on this device
      </button>
    </form>
  );
}
