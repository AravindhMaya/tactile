import { Suspense } from "react";
import Wall from "@/components/Wall";

export default function Home() {
  return (
    <div data-wide className="px-4 pt-5 pb-12 sm:px-5">
      <h1 className="sr-only">Tactile blocks</h1>
      <Suspense fallback={<div className="h-96 rounded-[28px] bg-tactile-bg" />}>
        <Wall />
      </Suspense>
    </div>
  );
}
