"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl pt-10">
      <h1 className="text-4xl">That didn&apos;t load</h1>
      <p className="mt-3 text-blush-dim">
        Date Night couldn&apos;t reach its database just now. Your places are safe — try again in a moment.
      </p>
      <button type="button" className="btn btn-primary mt-6" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
