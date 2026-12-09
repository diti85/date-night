import { Suspense } from "react";
import Loading from "@/app/(app)/loading";
import type { Metadata } from "next";
import { PasscodeForm, ProfileForm, SignOutButton, TasteProfile } from "@/components/us-forms";
import { requireCouple } from "@/lib/auth";
import { listPlaces } from "@/lib/data";

export const metadata: Metadata = { title: "Us" };

async function UsContent() {
  const couple = await requireCouple();
  const places = await listPlaces();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-5xl sm:text-6xl">
        {couple.nameA} &amp; {couple.nameB}
      </h1>

      <section className="mt-8" aria-labelledby="taste-title">
        <h2 id="taste-title" className="text-3xl">
          What you two like
        </h2>
        <div className="mt-3">
          <TasteProfile profile={couple.tasteProfile} placeCount={places.length} />
        </div>
      </section>

      <section className="mt-12" aria-labelledby="about-title">
        <h2 id="about-title" className="text-3xl">
          About you
        </h2>
        <p className="mt-1 mb-4 text-blush-dim">Every pick, plan and search uses this.</p>
        <ProfileForm couple={couple} />
      </section>

      <section className="mt-12" aria-labelledby="access-title">
        <h2 id="access-title" className="text-3xl">
          Passcode
        </h2>
        <p className="mt-1 mb-4 text-blush-dim">
          You both use the same passcode. Changing it signs out every other device.
        </p>
        <PasscodeForm />
        <div className="mt-8">
          <SignOutButton />
        </div>
      </section>
    </div>
  );
}

export default function UsPage() {
  // The session and data reads stream in behind this boundary, so navigation stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <UsContent />
    </Suspense>
  );
}
