import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6">
      <h1 className="text-5xl">Nothing at this table</h1>
      <p className="mt-3 text-blush-dim">That page doesn&apos;t exist.</p>
      <div>
        <Link href="/" className="btn btn-primary mt-6">
          Back to tonight
        </Link>
      </div>
    </main>
  );
}
