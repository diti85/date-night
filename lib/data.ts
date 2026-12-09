import "server-only";
import { sql } from "./db";
import type { DatePlan, Place, PlaceInput, SavedPlan } from "./types";

type PlaceRow = {
  id: string;
  name: string;
  area: string;
  tags: string[];
  status: "visited" | "wishlist";
  rating: number | null;
  price: number | null;
  notes: string;
  visits: number;
  last_visited: Date | string | null;
  source: string;
  created_at: Date | string;
};

function day(value: Date | string | null) {
  if (!value) return null;
  return typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

function toPlace(row: PlaceRow): Place {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    tags: row.tags ?? [],
    status: row.status,
    rating: row.rating,
    price: row.price,
    notes: row.notes,
    visits: row.visits,
    lastVisited: day(row.last_visited),
    source: row.source,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

/** Trims and bounds everything a person or a model hands us before it is stored. */
export function cleanPlaceInput(input: PlaceInput): PlaceInput {
  const rating =
    typeof input.rating === "number" && Number.isFinite(input.rating)
      ? Math.min(5, Math.max(0.5, Math.round(input.rating * 2) / 2))
      : null;
  const price =
    typeof input.price === "number" && Number.isFinite(input.price)
      ? Math.min(4, Math.max(1, Math.round(input.price)))
      : null;
  const tags = [
    ...new Set(
      (input.tags ?? [])
        .map((tag) => tag.trim().toLowerCase().slice(0, 30))
        .filter(Boolean),
    ),
  ].slice(0, 8);
  return {
    name: input.name.trim().slice(0, 120),
    area: (input.area ?? "").trim().slice(0, 160),
    tags,
    status: input.status === "wishlist" ? "wishlist" : "visited",
    rating: input.status === "wishlist" ? null : rating,
    price,
    notes: (input.notes ?? "").trim().slice(0, 2000),
  };
}

export async function listPlaces(): Promise<Place[]> {
  const rows = (await sql`select * from places order by lower(name)`) as PlaceRow[];
  return rows.map(toPlace);
}

export async function createPlace(input: PlaceInput, source = "manual"): Promise<Place> {
  const p = cleanPlaceInput(input);
  const visits = p.status === "visited" ? 1 : 0;
  const rows = (await sql`
    insert into places (name, area, tags, status, rating, price, notes, visits, source)
    values (${p.name}, ${p.area}, ${p.tags}, ${p.status}, ${p.rating}, ${p.price}, ${p.notes}, ${visits}, ${source})
    returning *`) as PlaceRow[];
  return toPlace(rows[0]);
}

export async function updatePlace(id: string, input: PlaceInput): Promise<Place | null> {
  const p = cleanPlaceInput(input);
  const rows = (await sql`
    update places set
      name = ${p.name}, area = ${p.area}, tags = ${p.tags}, status = ${p.status},
      rating = ${p.rating}, price = ${p.price}, notes = ${p.notes},
      visits = case when ${p.status} = 'visited' then greatest(visits, 1) else visits end,
      updated_at = now()
    where id = ${id}
    returning *`) as PlaceRow[];
  return rows[0] ? toPlace(rows[0]) : null;
}

export async function deletePlace(id: string) {
  await sql`delete from places where id = ${id}`;
}

/** Records a visit today and moves a wishlist place into the visited list. */
export async function recordVisit(id: string, rating?: number | null): Promise<Place | null> {
  const safeRating =
    typeof rating === "number" && Number.isFinite(rating)
      ? Math.min(5, Math.max(0.5, Math.round(rating * 2) / 2))
      : null;
  const rows = (await sql`
    update places set
      status = 'visited',
      visits = visits + 1,
      last_visited = current_date,
      rating = coalesce(${safeRating}, rating),
      updated_at = now()
    where id = ${id}
    returning *`) as PlaceRow[];
  return rows[0] ? toPlace(rows[0]) : null;
}

export async function findPlaceByName(name: string): Promise<Place | null> {
  const rows = (await sql`select * from places where lower(name) = ${name.trim().toLowerCase()} limit 1`) as PlaceRow[];
  return rows[0] ? toPlace(rows[0]) : null;
}

export function isFuture(iso: string | null) {
  return iso !== null && new Date(iso).getTime() > Date.now();
}

export async function setNextDate(iso: string | null) {
  await sql`update couple set next_date_at = ${iso} where id = 1`;
}

export async function saveTasteProfile(text: string) {
  await sql`update couple set taste_profile = ${text}, taste_profile_at = now() where id = 1`;
}

export async function savePlan(dateAt: string | null, plan: DatePlan): Promise<SavedPlan> {
  const rows = await sql`
    insert into plans (date_at, plan) values (${dateAt}, ${JSON.stringify(plan)}::jsonb)
    returning id, date_at, plan, created_at`;
  await sql`delete from plans where id not in (select id from plans order by created_at desc limit 10)`;
  return toSavedPlan(rows[0]);
}

function toSavedPlan(row: Record<string, unknown>): SavedPlan {
  return {
    id: row.id as string,
    dateAt: row.date_at ? new Date(row.date_at as string).toISOString() : null,
    plan: row.plan as DatePlan,
    createdAt: new Date(row.created_at as string).toISOString(),
  };
}

export async function latestPlan(): Promise<SavedPlan | null> {
  const rows = await sql`select id, date_at, plan, created_at from plans order by created_at desc limit 1`;
  return rows[0] ? toSavedPlan(rows[0]) : null;
}

export async function deletePlan(id: string) {
  await sql`delete from plans where id = ${id}`;
}
