import type { Metadata } from "next";
import Link from "next/link";
import { changelog, getBlock } from "@/lib/blocks";

export const metadata: Metadata = { title: "Changelog" };

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-tactile-ink">Changelog</h1>
      <p className="mt-2 text-tactile-muted">A new block every day.</p>
      <ol className="mt-8 flex flex-col gap-3">
        {changelog.map((entry) => {
          const block = getBlock(entry.slug);
          return (
            <li key={`${entry.date}-${entry.slug}`} className="rounded-[22px] bg-tactile-bg p-5">
              <time dateTime={entry.date} className="text-sm text-tactile-muted">
                {formatDate(entry.date)}
              </time>
              <h2 className="mt-1 text-lg font-semibold text-tactile-ink">
                <Link href={`/blocks/${entry.slug}`} className="hover:underline">
                  {entry.title}
                </Link>
                {block && <span className="ml-2 text-sm font-normal text-tactile-muted">{block.agentState}</span>}
              </h2>
              <p className="mt-1 text-[15px] text-tactile-ink">{entry.note}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
