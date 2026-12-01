"use client";

import Link from "next/link";
import { blockComponents } from "@/blocks";
import CopyButton from "@/components/CopyButton";
import { defaultValues, isNew, registry, type Block } from "@/lib/blocks";
import { useSiteTheme } from "@/lib/theme";

/**
 * One tile on the wall. The whole tile opens the block page; the preview inside
 * keeps animating but is not playable here (that happens on the block page).
 * Each block sets its own tile height, so the wall is uneven.
 */
export default function BlockCard({ block }: { block: Block }) {
  const Live = blockComponents[block.slug];
  const theme = useSiteTheme();
  const href = `/blocks/${block.slug}`;
  const install = `npx shadcn@latest add ${registry.homepage}/r/${block.slug}.json`;

  return (
    <article
      data-tile={block.slug}
      style={{ height: block.tile.height }}
      className="group relative flex flex-col rounded-[28px] bg-tactile-bg p-4 transition-colors hover:bg-tactile-soft"
    >
      {/* Covers the whole tile, so a click anywhere opens the block. */}
      <Link
        href={href}
        className="absolute inset-0 z-10 rounded-[28px] outline-offset-2"
        aria-label={`${block.name}: ${block.description}`}
      />

      <div className="pointer-events-none grid flex-1 place-items-center py-4" aria-hidden="true" inert>
        <div className="w-full max-w-sm">
          {Live ? <Live {...defaultValues(block)} fill={theme} compact keyboard="off" /> : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-tactile-card px-3 text-sm font-medium text-tactile-ink">
          {block.name}
          {isNew(block) && <span className="size-1.5 rounded-full bg-blue-600" title="New" />}
        </span>
        <p className="min-w-0 truncate text-sm text-tactile-muted opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          {block.description}
        </p>
        <div className="relative z-20 ml-auto">
          <CopyButton
            text={install}
            label={`Copy install command for ${block.name}`}
            copiedLabel="Install command copied"
            variant="icon"
          />
        </div>
      </div>
    </article>
  );
}

/** A placeholder tile that keeps the first row full until there are three real blocks. */
export function ComingSoonCard({ height }: { height: number }) {
  return (
    <div
      data-coming-soon
      style={{ height }}
      className="flex flex-col rounded-[28px] border border-dashed border-tactile-line p-4"
    >
      <div className="grid flex-1 place-items-center text-center">
        <div>
          <p className="text-sm font-medium text-tactile-ink">Coming soon</p>
          <p className="mt-1 text-sm text-tactile-muted">A new block lands every day.</p>
        </div>
      </div>
    </div>
  );
}
