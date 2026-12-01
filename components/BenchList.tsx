"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BENCH_KEY, getBlock, readJson, writeJson } from "@/lib/blocks";

export default function BenchList() {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => setSlugs(readJson<string[]>(BENCH_KEY, [])), []);

  const remove = (slug: string) => {
    const next = (slugs ?? []).filter((s) => s !== slug);
    writeJson(BENCH_KEY, next);
    setSlugs(next);
  };

  return (
    <aside aria-label="Saved to bench" className="h-fit rounded-3xl border border-tactile-line p-5">
      <h2 className="text-base font-semibold text-tactile-ink">On your bench</h2>
      {slugs === null ? null : slugs.length === 0 ? (
        <p className="mt-2 text-sm text-tactile-muted">
          Nothing yet. Open a block and press <span className="font-medium text-tactile-ink">Add to bench</span>.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {slugs.map((slug) => {
            const block = getBlock(slug);
            return (
              <li key={slug} className="flex items-center justify-between gap-2 rounded-2xl bg-tactile-soft px-3 py-2">
                <Link href={`/blocks/${slug}`} className="text-sm font-medium text-tactile-ink hover:underline">
                  {block?.name ?? slug}
                </Link>
                <button
                  type="button"
                  onClick={() => remove(slug)}
                  className="rounded-full px-2 py-1 text-xs font-medium text-tactile-muted hover:bg-tactile-page hover:text-tactile-ink"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
