"use client";

import { useActionState } from "react";
import { loginAction, setupAction, type FormState } from "@/app/actions";
import { Notice } from "./bits";

const START: FormState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, START);
  return (
    <form action={action} className="grid gap-4">
      <div>
        <label className="label" htmlFor="passcode">
          Your passcode
        </label>
        <input
          id="passcode"
          name="passcode"
          type="password"
          className="field"
          required
          autoFocus
          autoComplete="current-password"
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Checking…" : "Come in"}
      </button>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState(setupAction, START);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="nameA">
            Your name
          </label>
          <input id="nameA" name="nameA" className="field" required maxLength={40} autoComplete="given-name" />
        </div>
        <div>
          <label className="label" htmlFor="nameB">
            Your partner&apos;s name
          </label>
          <input id="nameB" name="nameB" className="field" required maxLength={40} autoComplete="off" />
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
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="passcode">
            Choose a passcode
          </label>
          <input
            id="passcode"
            name="passcode"
            type="password"
            className="field"
            required
            minLength={4}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm">
            Type it again
          </label>
          <input
            id="confirm"
            name="confirm"
            type="password"
            className="field"
            required
            minLength={4}
            autoComplete="new-password"
          />
        </div>
      </div>
      <p className="text-sm text-blush-dim">
        You&apos;ll both use this passcode to get in. At least 4 characters.
      </p>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Setting up…" : "Start Date Night"}
      </button>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
    </form>
  );
}
