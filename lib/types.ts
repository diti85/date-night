export type PlaceStatus = "visited" | "wishlist";

export type Place = {
  id: string;
  name: string;
  area: string;
  tags: string[];
  status: PlaceStatus;
  rating: number | null;
  price: number | null;
  notes: string;
  visits: number;
  lastVisited: string | null;
  source: string;
  createdAt: string;
};

export type PlaceInput = {
  name: string;
  area: string;
  tags: string[];
  status: PlaceStatus;
  rating: number | null;
  price: number | null;
  notes: string;
};

export type Couple = {
  nameA: string;
  nameB: string;
  city: string;
  preferences: string;
  nextDateAt: string | null;
  tasteProfile: string | null;
  tasteProfileAt: string | null;
};

export type PlanStep = {
  time: string;
  title: string;
  detail: string;
  placeName: string | null;
};

export type DatePlan = {
  title: string;
  summary: string;
  steps: PlanStep[];
  tip: string;
};

export type SavedPlan = {
  id: string;
  dateAt: string | null;
  plan: DatePlan;
  createdAt: string;
};

export type Pick = {
  place: Place;
  headline: string;
  why: string;
  order: string | null;
  runnerUp: { place: Place; why: string } | null;
};

export type Suggestion = {
  name: string;
  area: string;
  tags: string[];
  price: number | null;
  why: string;
  sourceUrl: string | null;
};

export const MOODS = [
  "Cozy",
  "Fancy",
  "Quick",
  "Cheap",
  "Adventurous",
  "Comfort food",
  "Light",
  "Celebrating",
  "“I'm not hungry”",
] as const;

export function mapsUrl(place: { name: string; area: string }, city: string) {
  const query = [place.name, place.area, city].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function priceLabel(price: number | null) {
  return price ? "$".repeat(price) : "";
}
