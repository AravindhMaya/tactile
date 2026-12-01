"use client";

import { ArrowLeft, Bookmark, Check, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { blockComponents } from "@/blocks";
import { Segmented } from "@/components/Controls";
import CodeView from "@/components/CodeView";
import ControlsPanel from "@/components/ControlsPanel";
import CopyButton from "@/components/CopyButton";
import {
  BENCH_KEY,
  SAVED_KEY,
  getBlock,
  hasAnyParam,
  readJson,
  registry,
  valuesFromParams,
  valuesToQuery,
  writeJson,
  type PropValue,
  type Values,
} from "@/lib/blocks";
import { buildPrompt, type RegistryItem } from "@/lib/prompt";

export default function BlockView({ slug }: { slug: string }) {
  const block = getBlock(slug)!;
  const Live = blockComponents[slug];
  const pathname = usePathname();
  const params = useSearchParams();

  const [values, setValues] = useState<Values>(() => valuesFromParams(block, params));
  const [view, setView] = useState<"preview" | "code">("preview");
  const [item, setItem] = useState<RegistryItem | null>(null);
  const [saved, setSaved] = useState(false);
  const [onBench, setOnBench] = useState(false);

  const writeUrl = useCallback(
    (next: Values) => {
      window.history.replaceState(window.history.state, "", `${pathname}?${valuesToQuery(block, next)}`);
    },
    [block, pathname],
  );

  // First visit without settings in the URL: restore the last saved settings, if any.
  useEffect(() => {
    if (hasAnyParam(block, new URLSearchParams(window.location.search))) return;
    const savedQuery = readJson<Record<string, string>>(SAVED_KEY, {})[slug];
    if (savedQuery) {
      const restored = valuesFromParams(block, new URLSearchParams(savedQuery));
      setValues(restored);
      writeUrl(restored);
    }
    setOnBench(readJson<string[]>(BENCH_KEY, []).includes(slug));
  }, [block, slug, writeUrl]);

  // The registry file is the single source for the code, so Copy copies exactly what is shown.
  useEffect(() => {
    let alive = true;
    fetch(`/r/${slug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: RegistryItem | null) => alive && setItem(json))
      .catch(() => alive && setItem(null));
    return () => {
      alive = false;
    };
  }, [slug]);

  const update = (name: string, value: PropValue) => {
    const next = { ...values, [name]: value };
    setValues(next);
    writeUrl(next);
    setSaved(false);
  };

  const save = () => {
    const all = readJson<Record<string, string>>(SAVED_KEY, {});
    if (writeJson(SAVED_KEY, { ...all, [slug]: valuesToQuery(block, values) })) setSaved(true);
  };

  const addToBench = () => {
    const bench = readJson<string[]>(BENCH_KEY, []);
    if (writeJson(BENCH_KEY, bench.includes(slug) ? bench : [...bench, slug])) setOnBench(true);
  };

  const stageTheme = typeof values.fill === "string" ? values.fill : "light";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top bar */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="inline-flex h-10 w-fit items-center gap-2 rounded-full pr-3 pl-2 text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back
        </Link>
        <div className="max-md:order-last max-md:col-span-2 max-md:justify-self-center">
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "preview", label: "Preview" },
              { value: "code", label: "Code" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1">
          <button
            type="button"
            onClick={save}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-tactile-muted hover:bg-tactile-soft hover:text-tactile-ink"
          >
            {saved ? <Check size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
            <span aria-live="polite">{saved ? "Saved" : "Save"}</span>
          </button>
          <CopyButton text={() => window.location.href} label="Copy link" />
          <CopyButton
            text={() => (item ? buildPrompt(block, item, values, `${registry.homepage}/r/${slug}.json`) : "")}
            label="Copy prompt"
            variant="outline"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Stage / code */}
        <div className="min-w-0">
          {view === "preview" ? (
            <div
              data-theme={stageTheme}
              aria-label={`${block.name} preview`}
              role="region"
              className="grid min-h-[560px] place-items-center rounded-3xl bg-tactile-bg px-4 py-10 transition-colors"
            >
              {Live ? (
                <Live {...values} keyboard="page" showHint className="w-full max-w-xl" />
              ) : (
                <p className="text-tactile-muted">Preview unavailable.</p>
              )}
            </div>
          ) : (
            <CodeView block={block} item={item} values={values} />
          )}

          {/* About */}
          <section className="mt-10 max-w-3xl">
            <h1 className="text-2xl font-semibold tracking-tight text-tactile-ink">{block.name}</h1>
            <p className="mt-2 text-base text-tactile-muted">{block.description}</p>
            <p className="mt-4 text-[15px] leading-relaxed text-tactile-ink">{block.longDescription}</p>

            <h2 className="mt-8 text-base font-semibold text-tactile-ink">Props</h2>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-tactile-line">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-tactile-soft text-tactile-muted">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">Prop</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Type</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Default</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {block.props.map((p) => (
                    <tr key={p.name} className="border-t border-tactile-line align-top">
                      <td className="tactile-code px-4 py-2.5 font-medium text-tactile-ink">{p.name}</td>
                      <td className="tactile-code px-4 py-2.5 text-tactile-muted">{p.type}</td>
                      <td className="tactile-code px-4 py-2.5 text-tactile-ink">{JSON.stringify(p.default)}</td>
                      <td className="px-4 py-2.5 text-tactile-ink">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-6 text-sm font-medium text-tactile-ink">
              {block.free ? `Free under ${block.license}.` : block.license}
            </p>
          </section>
        </div>

        {/* Control panel */}
        <aside
          aria-label={`${block.name} controls`}
          className="flex h-fit flex-col gap-6 rounded-3xl border border-tactile-line bg-tactile-page p-5 lg:sticky lg:top-24"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-tactile-ink">{block.name}</h2>
            <span className="rounded-full bg-tactile-soft px-2 py-0.5 text-xs font-medium text-tactile-muted">
              {block.gesture}
            </span>
          </div>
          <ControlsPanel block={block} values={values} onChange={update} />
          <button
            type="button"
            onClick={addToBench}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-tactile-ink text-sm font-medium text-tactile-page transition-opacity hover:opacity-90"
          >
            {onBench ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            <span aria-live="polite">{onBench ? "On your bench" : "Add to bench"}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
