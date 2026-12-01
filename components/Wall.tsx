"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BlockCard from "@/components/BlockCard";
import { GESTURES, blocks, type Gesture } from "@/lib/blocks";

export default function Wall() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const g = params.get("g");
  const gesture = GESTURES.find((x) => x.toLowerCase() === g?.toLowerCase()) ?? null;

  const shown = blocks.filter(
    (b) => (!q || b.name.toLowerCase().includes(q)) && (!gesture || b.gesture === gesture),
  );

  const setGesture = (next: Gesture | null) => {
    const p = new URLSearchParams(params.toString());
    if (next) p.set("g", next.toLowerCase());
    else p.delete("g");
    router.replace(p.toString() ? `${pathname}?${p}` : pathname, { scroll: false });
  };

  const count = (x: Gesture) => blocks.filter((b) => b.gesture === x).length;

  return (
    <section aria-label="Blocks" className="mt-10">
      <div role="group" aria-label="Filter by gesture" className="flex flex-wrap gap-2">
        {[null, ...GESTURES].map((x) => {
          const active = x === gesture;
          return (
            <button
              key={x ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setGesture(x)}
              className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${
                active
                  ? "border-tactile-ink bg-tactile-ink text-tactile-page"
                  : "border-tactile-line text-tactile-ink hover:bg-tactile-soft"
              }`}
            >
              {x ?? "All"}
              <span className={`ml-1.5 tabular-nums ${active ? "opacity-70" : "text-tactile-muted"}`}>
                {x ? count(x) : blocks.length}
              </span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} {shown.length === 1 ? "block" : "blocks"} shown
      </p>

      {shown.length > 0 ? (
        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,400px),1fr))] gap-5">
          {shown.map((block) => (
            <BlockCard key={block.slug} block={block} />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid min-h-64 place-items-center rounded-3xl border border-dashed border-tactile-line px-6 text-center">
          <div>
            <p className="font-medium text-tactile-ink">No blocks match{q ? ` “${q}”` : ""}{gesture ? ` in ${gesture}` : ""}.</p>
            <p className="mt-1 text-sm text-tactile-muted">More blocks are on the way.</p>
            <button
              type="button"
              onClick={() => router.replace(pathname, { scroll: false })}
              className="mt-4 h-9 rounded-full border border-tactile-line px-4 text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
            >
              Clear filters
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
