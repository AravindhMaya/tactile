"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import BlockCard, { ComingSoonCard } from "@/components/BlockCard";
import { AGENT_STATES, blocks, type AgentState } from "@/lib/blocks";

const GAP = 20;
/** Heights for placeholder tiles, so a short wall still reads as uneven. */
const PLACEHOLDER_HEIGHTS = [360, 420];

/** 1 column on phones, 2 on tablets, 3 on desktop. */
function useColumnCount() {
  return useSyncExternalStore(
    (cb) => {
      const queries = ["(min-width: 640px)", "(min-width: 1024px)"].map((q) => window.matchMedia(q));
      queries.forEach((q) => q.addEventListener("change", cb));
      return () => queries.forEach((q) => q.removeEventListener("change", cb));
    },
    () => (window.matchMedia("(min-width: 1024px)").matches ? 3 : window.matchMedia("(min-width: 640px)").matches ? 2 : 1),
    () => 3,
  );
}

/** Put each tile in the shortest column, in order, so heights stay uneven but balanced. */
function toColumns(items: { key: string; height: number; node: ReactNode }[], count: number) {
  const cols = Array.from({ length: count }, () => ({ height: 0, items: [] as ReactNode[] }));
  for (const item of items) {
    const col = cols.reduce((a, b) => (b.height < a.height ? b : a));
    col.items.push(item.node);
    col.height += item.height + GAP;
  }
  return cols;
}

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

  const columnCount = useColumnCount();
  const filtering = Boolean(q || state);
  const tiles = shown.map((b) => ({ key: b.slug, height: b.tile.height, node: <BlockCard key={b.slug} block={b} /> }));
  if (!filtering) {
    PLACEHOLDER_HEIGHTS.slice(0, Math.max(0, 3 - tiles.length)).forEach((h, i) =>
      tiles.push({ key: `soon-${i}`, height: h, node: <ComingSoonCard key={`soon-${i}`} height={h} /> }),
    );
  }
  const columns = toColumns(tiles, columnCount);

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
        <div className="mt-5 grid items-start gap-5" style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}>
          {columns.map((col, i) => (
            <div key={i} className="flex flex-col gap-5">
              {col.items}
            </div>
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
