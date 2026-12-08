"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { blockComponents } from "@/blocks";
import CopyButton from "@/components/CopyButton";
import { defaultValues, isNew, registry, type Block } from "@/lib/blocks";
import { useSiteTheme } from "@/lib/theme";

/**
 * One tile on the wall. The preview plays on its own and is fully usable in place
 * (hover, focus, tap). The block opens from the name pill, not from the preview.
 * Each block sets its own tile height, so the wall is uneven. That height is a
 * minimum: a preview that grows when you use it (an open list) makes its tile
 * taller, and the tiles below in that column move down with it.
 */
export default function BlockCard({ block }: { block: Block }) {
  const Live = blockComponents[block.slug];
  const theme = useSiteTheme();
  const href = `/blocks/${block.slug}`;
  const install = `npx shadcn@latest add ${registry.homepage}/r/${block.slug}.json`;

  return (
    <article
      data-tile={block.slug}
      style={{ minHeight: block.tile.height }}
      className="group relative flex flex-col rounded-[28px] bg-tactile-bg p-4 transition-colors hover:bg-tactile-soft"
    >
      <div className="grid flex-1 place-items-center py-4">
        <div className="w-full max-w-sm">
          {Live ? <Live {...defaultValues(block)} fill={theme} compact float keyboard="off" autoStart={block.slug === "tick"} /> : null}
        </div>
      </div>

      {/* Info stays out of the way until hover or keyboard focus. Touch screens always show it. */}
      <div className="flex items-center gap-2 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100">
        <Link
          href={href}
          aria-label={`Open ${block.name}: ${block.description}`}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-tactile-card px-3 text-sm font-medium text-tactile-ink outline-offset-2 transition-colors hover:bg-tactile-line"
        >
          {block.name}
          {isNew(block) && <span className="size-1.5 rounded-full bg-blue-600" title="New" />}
          <ArrowUpRight size={14} aria-hidden className="-mr-0.5 text-tactile-muted" />
        </Link>
        <p className="min-w-0 truncate text-sm text-tactile-muted">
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
