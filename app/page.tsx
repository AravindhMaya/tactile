import { Suspense } from "react";
import Wall from "@/components/Wall";

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-tactile-ink sm:text-4xl">
          Interactive components for AI products.
        </h1>
        <p className="mt-3 text-base text-tactile-muted">
          Play with each block right here, tune it on its own page, then copy it into your app.
        </p>
      </div>
      <Suspense fallback={<div className="mt-10 h-96 rounded-3xl bg-tactile-bg" />}>
        <Wall />
      </Suspense>
    </div>
  );
}
