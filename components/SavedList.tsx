"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BENCH_KEY, SAVED_KEY, getBlock, readJson, writeJson } from "@/lib/blocks";

/** Blocks the visitor saved, with their tuned settings. Stored in this browser only. */
export default function SavedList() {
  const [slugs, setSlugs] = useState<string[] | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    setSlugs(readJson<string[]>(BENCH_KEY, []));
    setSettings(readJson<Record<string, string>>(SAVED_KEY, {}));
  }, []);

  const remove = (slug: string) => {
    const next = (slugs ?? []).filter((s) => s !== slug);
    const rest = { ...settings };
    delete rest[slug];
    writeJson(BENCH_KEY, next);
    writeJson(SAVED_KEY, rest);
    setSlugs(next);
    setSettings(rest);
  };

  if (slugs === null) return null;

  if (slugs.length === 0) {
    return (
      <div className="mt-6 grid min-h-64 place-items-center rounded-[28px] bg-tactile-bg px-6 text-center">
        <div>
          <p className="font-medium text-tactile-ink">Nothing saved yet.</p>
          <p className="mt-1 text-sm text-tactile-muted">Open a block, tune it, then press Save. It will wait for you here.</p>
          <Link
            href="/"
            className="mt-4 inline-flex h-9 items-center rounded-full bg-tactile-ink px-4 text-sm font-medium text-tactile-page"
          >
            Browse blocks
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ul className="mt-6 flex flex-col gap-3">
      {slugs.map((slug) => {
        const block = getBlock(slug);
        const query = settings[slug];
        return (
          <li key={slug} className="flex items-center gap-3 rounded-[22px] bg-tactile-bg p-3 pl-5">
            <div className="min-w-0 flex-1">
              <Link href={`/blocks/${slug}${query ? `?${query}` : ""}`} className="font-medium text-tactile-ink hover:underline">
                {block?.name ?? slug}
              </Link>
              <p className="truncate text-sm text-tactile-muted">
                {query ? "Opens with your saved settings." : block?.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove(slug)}
              className="h-9 rounded-full bg-tactile-card px-4 text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
            >
              Remove
            </button>
          </li>
        );
      })}
    </ul>
  );
}
