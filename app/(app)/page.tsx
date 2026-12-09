import { Suspense } from "react";
import Loading from "@/app/(app)/loading";
import Link from "next/link";
import { CountdownLine } from "@/components/countdown";
import { Tonight } from "@/components/tonight";
import { requireCouple } from "@/lib/auth";
import { isFuture, listPlaces } from "@/lib/data";

async function TonightContent() {
  const couple = await requireCouple();
  const places = await listPlaces();

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-blush-dim">
        {couple.nameA} &amp; {couple.nameB}
        {couple.nextDateAt && isFuture(couple.nextDateAt) ? (
          <>
            {" — "}
            <Link href="/plan" className="underline decoration-velvet-line underline-offset-4 hover:decoration-blush">
              <CountdownLine iso={couple.nextDateAt} />
            </Link>
          </>
        ) : null}
      </p>
      <h1 className="mt-2 text-5xl sm:text-6xl">What are we eating tonight?</h1>

      {places.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-velvet-line p-6">
          <h2 className="text-2xl">Your list is empty</h2>
          <p className="mt-2 text-blush-dim">
            Add the places you two already love, and the ones you keep meaning to try. Once there are a few, I can
            pick tonight&apos;s dinner for you.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/places" className="btn btn-primary">
              Add your first place
            </Link>
            <Link href="/ask" className="btn btn-quiet">
              Tell the concierge instead
            </Link>
          </div>
        </div>
      ) : (
        <Tonight city={couple.city} placeCount={places.length} />
      )}
    </div>
  );
}

export default function TonightPage() {
  // The session and data reads stream in behind this boundary, so navigation stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <TonightContent />
    </Suspense>
  );
}
