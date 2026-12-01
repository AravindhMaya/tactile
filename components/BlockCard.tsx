"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { blockComponents } from "@/blocks";
import { defaultValues, type Block } from "@/lib/blocks";

/** One block on the wall: a small, working preview plus its name, gesture and description. */
export default function BlockCard({ block }: { block: Block }) {
  const router = useRouter();
  const Live = blockComponents[block.slug];
  const href = `/blocks/${block.slug}`;

  return (
    <article
      className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-tactile-line bg-tactile-page transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
      onClick={(e) => {
        // The live preview stays interactive; anywhere else on the card opens the block.
        if ((e.target as HTMLElement).closest("[data-live], a, button")) return;
        router.push(href);
      }}
    >
      <div data-live data-theme="light" className="grid min-h-80 cursor-default place-items-center bg-tactile-bg px-4 py-6">
        {Live ? <Live {...defaultValues(block)} compact keyboard="self" className="w-full max-w-sm" /> : null}
      </div>
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-tactile-ink">
              <Link href={href} className="outline-none focus-visible:underline">
                {block.name}
              </Link>
            </h2>
            <span className="rounded-full bg-tactile-soft px-2 py-0.5 text-xs font-medium text-tactile-muted">
              {block.gesture}
            </span>
          </div>
          <p className="mt-1 text-sm text-tactile-muted">{block.description}</p>
        </div>
        <Link
          href={href}
          aria-label={`Open ${block.name}`}
          className="grid size-9 shrink-0 place-items-center rounded-full text-tactile-muted transition-colors group-hover:bg-tactile-ink group-hover:text-tactile-page"
        >
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
