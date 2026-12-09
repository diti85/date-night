import { Suspense } from "react";
import Loading from "@/app/(app)/loading";
import type { Metadata } from "next";
import { PlacesBoard } from "@/components/places-board";
import { requireCouple } from "@/lib/auth";
import { listPlaces } from "@/lib/data";

export const metadata: Metadata = { title: "Places" };

async function PlacesContent() {
  const couple = await requireCouple();
  const places = await listPlaces();
  return <PlacesBoard places={places} city={couple.city} />;
}

export default function PlacesPage() {
  // The session and data reads stream in behind this boundary, so navigation stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <PlacesContent />
    </Suspense>
  );
}
