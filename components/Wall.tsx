"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BlockCard from "@/components/BlockCard";
import { AGENT_STATES, blocks, type AgentState } from "@/lib/blocks";

export default function Wall() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const raw = params.get("state");
  const state = AGENT_STATES.find((s) => s.toLowerCase() === raw?.toLowerCase()) ?? null;

  // Newest first.
  const shown = [...blocks]
    .sort((a, b) => b.added.localeCompare(a.added))
    .filter(
      (b) =>
        (!q || `${b.name} ${b.description} ${b.agentState}`.toLowerCase().includes(q)) &&
        (!state || b.agentState === state),
    );

  const setState = (next: AgentState | null) => {
    const p = new URLSearchParams(params.toString());
    if (next) p.set("state", next.toLowerCase());
    else p.delete("state");
    router.replace(p.toString() ? `${pathname}?${p}` : pathname, { scroll: false });
  };

  return (
    <section aria-label="Blocks">
      <div role="group" aria-label="Filter by agent state" className="flex flex-wrap gap-2">
        {[null, ...AGENT_STATES].map((s) => {
          const active = s === state;
          return (
            <button
              key={s ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setState(s)}
              className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${
                active
                  ? "border-tactile-ink bg-tactile-ink text-tactile-page"
                  : "border-tactile-line text-tactile-ink hover:bg-tactile-soft"
              }`}
            >
              {s ?? "All"}
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} {shown.length === 1 ? "block" : "blocks"} shown
      </p>

      {shown.length > 0 ? (
        <div className="mt-5 gap-5 sm:columns-2 lg:columns-3">
          {shown.map((block) => (
            <BlockCard key={block.slug} block={block} />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid min-h-64 place-items-center rounded-[28px] bg-tactile-bg px-6 text-center">
          <div>
            <p className="font-medium text-tactile-ink">
              No blocks {state ? `for ${state.toLowerCase()} ` : ""}
              {q ? `match “${q}” ` : ""}yet.
            </p>
            <p className="mt-1 text-sm text-tactile-muted">A new block lands every day. Check the changelog.</p>
            <button
              type="button"
              onClick={() => router.replace(pathname, { scroll: false })}
              className="mt-4 h-9 rounded-full border border-tactile-line bg-tactile-page px-4 text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
            >
              Show all blocks
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
