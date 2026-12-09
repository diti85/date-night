import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Flame, Thinking } from "@/components/bits";
import { LoginForm, SetupForm } from "@/components/welcome-forms";
import { getCouple, hasSession } from "@/lib/auth";

async function Gate() {
  const [couple, signedIn] = await Promise.all([getCouple(), hasSession()]);
  if (couple && signedIn) redirect("/");

  if (!couple) {
    return (
      <>
        <h1 className="text-5xl sm:text-6xl">Never argue about dinner again</h1>
        <p className="mt-4 text-blush-dim">
          Date Night keeps the places you two love and the ones you want to try, then picks where to eat when
          neither of you can decide. Set it up once; it takes a minute.
        </p>
        <div className="mt-8">
          <SetupForm />
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-5xl sm:text-6xl">Hungry?</h1>
      <p className="mt-4 text-blush-dim">This table is reserved for two. Enter your passcode to sit down.</p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </>
  );
}

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-6 py-12">
      <div className="mb-8 flex items-center gap-2">
        <Flame className="h-9 w-8" />
        <span className="font-display text-3xl leading-none">Date Night</span>
      </div>
      <Suspense
        fallback={
          <p className="text-blush-dim">
            <Thinking label="Setting the table" />
          </p>
        }
      >
        <Gate />
      </Suspense>
    </main>
  );
}
