import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "@/components/bits";
import { DesktopNav, MobileTabs } from "@/components/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-5 pb-2 lg:pt-7">
        <Link href="/" className="flex items-center gap-2" aria-label="Date Night, home">
          <Flame className="h-7 w-6" />
          <span className="font-display text-2xl leading-none">Date Night</span>
        </Link>
        <Suspense>
          <DesktopNav />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-4 pb-28 lg:pb-16">{children}</main>
      <Suspense>
        <MobileTabs />
      </Suspense>
    </div>
  );
}
