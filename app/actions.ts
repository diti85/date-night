"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  allowLoginAttempt,
  authorize,
  createSession,
  destroyAllSessions,
  destroySession,
  getPasscodeHash,
  hashPasscode,
  recordFailedLogin,
  verifyPasscode,
} from "@/lib/auth";
import * as data from "@/lib/data";
import { sql } from "@/lib/db";
import type { Place, PlaceInput } from "@/lib/types";

export type FormState = { error?: string; ok?: string };

const NOT_SIGNED_IN = "You're signed out. Reload the page and enter your passcode.";

function field(form: FormData, name: string, max = 200) {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function setupAction(_: FormState, form: FormData): Promise<FormState> {
  const nameA = field(form, "nameA", 40);
  const nameB = field(form, "nameB", 40);
  const city = field(form, "city", 80);
  const passcode = String(form.get("passcode") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (!nameA || !nameB) return { error: "Add both of your names." };
  if (passcode.length < 4) return { error: "Use a passcode with at least 4 characters." };
  if (passcode !== confirm) return { error: "The two passcodes don't match." };

  const rows = await sql`
    insert into couple (id, name_a, name_b, city, passcode_hash)
    values (1, ${nameA}, ${nameB}, ${city}, ${hashPasscode(passcode)})
    on conflict (id) do nothing
    returning id`;
  if (rows.length === 0) return { error: "This app is already set up. Reload and enter the passcode." };

  await createSession();
  redirect("/");
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const passcode = String(form.get("passcode") ?? "");
  if (!(await allowLoginAttempt())) {
    return { error: "Too many wrong tries. Wait 15 minutes and try again." };
  }
  const stored = await getPasscodeHash();
  if (!stored || !passcode || !verifyPasscode(passcode, stored)) {
    await recordFailedLogin();
    return { error: "That's not the passcode." };
  }
  await createSession();
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/welcome");
}

export async function savePlaceAction(
  id: string | null,
  input: PlaceInput,
  source = "manual",
): Promise<{ place?: Place; error?: string }> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  if (!input.name?.trim()) return { error: "Give the place a name." };
  const place = id ? await data.updatePlace(id, input) : await data.createPlace(input, source);
  if (!place) return { error: "That place no longer exists." };
  refresh();
  return { place };
}

export async function deletePlaceAction(id: string): Promise<{ error?: string }> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  await data.deletePlace(id);
  refresh();
  return {};
}

export async function recordVisitAction(
  id: string,
  rating?: number | null,
): Promise<{ place?: Place; error?: string }> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  const place = await data.recordVisit(id, rating);
  if (!place) return { error: "That place no longer exists." };
  refresh();
  return { place };
}

export async function setDateAction(iso: string | null): Promise<{ error?: string }> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  if (iso !== null) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return { error: "Pick a valid date and time." };
    if (date.getTime() < Date.now()) return { error: "Pick a time in the future." };
    await data.setNextDate(date.toISOString());
  } else {
    await data.setNextDate(null);
  }
  refresh();
  return {};
}

export async function deletePlanAction(id: string): Promise<{ error?: string }> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  await data.deletePlan(id);
  refresh();
  return {};
}

export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  const nameA = field(form, "nameA", 40);
  const nameB = field(form, "nameB", 40);
  if (!nameA || !nameB) return { error: "Add both of your names." };
  await sql`
    update couple set
      name_a = ${nameA}, name_b = ${nameB},
      city = ${field(form, "city", 80)},
      preferences = ${field(form, "preferences", 1000)}
    where id = 1`;
  refresh();
  return { ok: "Saved" };
}

export async function changePasscodeAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await authorize())) return { error: NOT_SIGNED_IN };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const stored = await getPasscodeHash();
  if (!(await allowLoginAttempt())) {
    return { error: "Too many wrong tries. Wait 15 minutes and try again." };
  }
  if (!stored || !verifyPasscode(current, stored)) {
    await recordFailedLogin();
    return { error: "The current passcode is wrong." };
  }
  if (next.length < 4) return { error: "Use a passcode with at least 4 characters." };
  await sql`update couple set passcode_hash = ${hashPasscode(next)} where id = 1`;
  await destroyAllSessions();
  await createSession();
  return { ok: "Passcode changed. Other devices are signed out." };
}
