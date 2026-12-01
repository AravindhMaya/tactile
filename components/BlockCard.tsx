"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { blockComponents } from "@/blocks";
import CopyButton from "@/components/CopyButton";
import { defaultValues, isNew, registry, type Block } from "@/lib/blocks";

/**
 * One tile on the wall: the live block in the middle, its name bottom-left,
 * copy and open bottom-right. Each block sets its own tile height.
 */
export default function BlockCard({ block }: { block: Block }) {
  const router = useRouter();
  const Live = blockComponents[block.slug];
  const href = `/blocks/${block.slug}`;
  const install = `npx shadcn@latest add ${registry.homepage}/r/${block.slug}.json`;

  return (
    <article
      data-tile={block.slug}
      aria-label={block.name}
      style={{ minHeight: block.tile.height }}
      className="mb-5 flex cursor-pointer break-inside-avoid flex-col rounded-[28px] bg-tactile-bg p-4"
      onClick={(e) => {
        // The live block stays playable; the rest of the tile opens the block page.
        if ((e.target as HTMLElement).closest("[data-live], a, button")) return;
        router.push(href);
      }}
    >
      <div data-theme="light" className="grid flex-1 place-items-center py-4">
        {/* Only the block itself is playable; the grey around it opens the block page. */}
        <div data-live className="w-full max-w-sm cursor-default">
          {Live ? <Live {...defaultValues(block)} compact keyboard="self" /> : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href={href}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-tactile-card px-4 text-[15px] font-medium text-tactile-ink hover:bg-tactile-soft"
        >
          {block.name}
          {isNew(block) && (
            <span className="size-2 rounded-full bg-blue-600">
              <span className="sr-only">, new</span>
            </span>
          )}
        </Link>
        <span className="sr-only">{block.description}</span>
        <div className="ml-auto flex items-center gap-2">
          <CopyButton text={install} label={`Copy install command for ${block.name}`} copiedLabel="Install command copied" variant="icon" />
          <Link
            href={href}
            aria-label={`Open and tune ${block.name}`}
            title="Open and tune"
            className="grid size-10 place-items-center rounded-full bg-tactile-card text-tactile-ink hover:bg-tactile-soft"
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
