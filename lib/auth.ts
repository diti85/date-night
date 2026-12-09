import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import type { Couple } from "./types";

export const SESSION_COOKIE = "dn_session";
const SESSION_DAYS = 90;
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MINUTES = 15;

export function hashPasscode(passcode: string) {
  const salt = randomBytes(16);
  const key = scryptSync(passcode, salt, 32);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export function verifyPasscode(passcode: string, stored: string) {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(passcode, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession() {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql`insert into sessions (token_hash, expires_at) values (${hashToken(token)}, ${expires.toISOString()})`;
  await sql`delete from sessions where expires_at < now()`;
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
  store.delete(SESSION_COOKIE);
}

/** Signs out every device, used when the passcode changes. */
export async function destroyAllSessions() {
  await sql`delete from sessions`;
}

export async function hasSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const rows = await sql`select 1 from sessions where token_hash = ${hashToken(token)} and expires_at > now()`;
  return rows.length > 0;
}

type CoupleRow = {
  name_a: string;
  name_b: string;
  city: string;
  preferences: string;
  passcode_hash: string;
  next_date_at: Date | string | null;
  taste_profile: string | null;
  taste_profile_at: Date | string | null;
};

function iso(value: Date | string | null) {
  return value ? new Date(value).toISOString() : null;
}

async function coupleRow() {
  const rows = (await sql`select * from couple where id = 1`) as CoupleRow[];
  return rows[0] ?? null;
}

export async function getCouple(): Promise<Couple | null> {
  const row = await coupleRow();
  if (!row) return null;
  return {
    nameA: row.name_a,
    nameB: row.name_b,
    city: row.city,
    preferences: row.preferences,
    nextDateAt: iso(row.next_date_at),
    tasteProfile: row.taste_profile,
    tasteProfileAt: iso(row.taste_profile_at),
  };
}

export async function getPasscodeHash() {
  return (await coupleRow())?.passcode_hash ?? null;
}

/** For pages: sends visitors without a valid session to the welcome screen. */
export async function requireCouple(): Promise<Couple> {
  const [couple, signedIn] = await Promise.all([getCouple(), hasSession()]);
  if (!couple || !signedIn) redirect("/welcome");
  return couple;
}

/** For route handlers and actions: returns null instead of redirecting. */
export async function authorize(): Promise<Couple | null> {
  const [couple, signedIn] = await Promise.all([getCouple(), hasSession()]);
  return couple && signedIn ? couple : null;
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Returns false when this address has used up its passcode attempts. */
export async function allowLoginAttempt() {
  const ip = await clientIp();
  await sql`delete from login_attempts where at < now() - interval '1 day'`;
  const rows = await sql`
    select count(*)::int as n from login_attempts
    where ip = ${ip} and at > now() - make_interval(mins => ${ATTEMPT_WINDOW_MINUTES})`;
  return (rows[0].n as number) < MAX_ATTEMPTS;
}

export async function recordFailedLogin() {
  const ip = await clientIp();
  await sql`insert into login_attempts (ip) values (${ip})`;
}
