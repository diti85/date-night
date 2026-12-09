import { Suspense } from "react";
import Loading from "@/app/(app)/loading";
import type { Metadata } from "next";
import { Concierge } from "@/components/concierge";
import { requireCouple } from "@/lib/auth";

export const metadata: Metadata = { title: "Ask" };

async function AskContent() {
  const couple = await requireCouple();
  return <Concierge nameA={couple.nameA} nameB={couple.nameB} />;
}

export default function AskPage() {
  // The session and data reads stream in behind this boundary, so navigation stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <AskContent />
    </Suspense>
  );
}
