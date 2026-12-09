import { Suspense } from "react";
import Loading from "@/app/(app)/loading";
import type { Metadata } from "next";
import { PlanBoard } from "@/components/plan-board";
import { requireCouple } from "@/lib/auth";
import { isFuture, latestPlan, listPlaces } from "@/lib/data";

export const metadata: Metadata = { title: "Plan" };

async function PlanContent() {
  const couple = await requireCouple();
  const [plan, places] = await Promise.all([latestPlan(), listPlaces()]);
  const upcoming = isFuture(couple.nextDateAt) ? couple.nextDateAt : null;
  return <PlanBoard upcoming={upcoming} plan={plan} placeCount={places.length} />;
}

export default function PlanPage() {
  // The session and data reads stream in behind this boundary, so navigation stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <PlanContent />
    </Suspense>
  );
}
