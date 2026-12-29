"use client";

import { ArrowLeft, Bookmark, BookmarkCheck, RotateCcw, Shuffle, Undo2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { blockComponents } from "@/blocks";
import Anatomy from "@/components/Anatomy";
import IconMorphAnatomy from "@/components/IconMorphAnatomy";
import CodeView from "@/components/CodeView";
import ContextScenes from "@/components/ContextScenes";
import { Segmented } from "@/components/Controls";
import StageSwitch from "@/components/StageSwitch";
import ControlsPanel from "@/components/ControlsPanel";
import CopyButton from "@/components/CopyButton";
import {
  BENCH_KEY,
  SAVED_KEY,
  defaultValues,
  getBlock,
  hasAnyParam,
  onStage,
  readJson,
  registry,
  shuffleValues,
  valuesFromParams,
  valuesToQuery,
  writeJson,
  type Values,
} from "@/lib/blocks";
import { buildPrompt, type RegistryItem } from "@/lib/prompt";
import { useSiteTheme } from "@/lib/theme";

type View = "preview" | "context" | "anatomy" | "effects" | "code";
const PROPS_SHOWN = 4;

export default function BlockView({ slug }: { slug: string }) {
  const block = getBlock(slug)!;
  const Live = blockComponents[slug];
  const pathname = usePathname();
  const params = useSearchParams();

  const siteTheme = useSiteTheme();
  // Fill follows the site mode until it is set on purpose (URL, saved settings or the switch).
  const fillLocked = useRef(params.has("fill"));
  const [values, setValues] = useState<Values>(() => {
    const v = valuesFromParams(block, params);
    if (!params.has("fill") && "fill" in v && typeof document !== "undefined") {
      v.fill = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    }
    return v;
  });
  const [view, setView] = useState<View>("preview");
  const [item, setItem] = useState<RegistryItem | null>(null);
  const [saved, setSaved] = useState(false);
  const [allProps, setAllProps] = useState(false);

  const install = `npx shadcn@latest add ${registry.homepage}/r/${slug}.json`;

  const writeUrl = useCallback(
    (next: Values) => {
      window.history.replaceState(window.history.state, "", `${pathname}?${valuesToQuery(block, next)}`);
    },
    [block, pathname],
  );

  // A plain visit restores the settings saved for this block, if any.
  useEffect(() => {
    const isSaved = readJson<string[]>(BENCH_KEY, []).includes(slug);
    setSaved(isSaved);
    if (hasAnyParam(block, new URLSearchParams(window.location.search))) return;
    const savedQuery = readJson<Record<string, string>>(SAVED_KEY, {})[slug];
    if (savedQuery) {
      fillLocked.current = true;
      const restored = valuesFromParams(block, new URLSearchParams(savedQuery));
      setValues(restored);
      writeUrl(restored);
    }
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

  useEffect(() => {
    if (fillLocked.current) return;
    setValues((v) => ("fill" in v && v.fill !== siteTheme ? { ...v, fill: siteTheme } : v));
  }, [siteTheme]);

  const update = (patch: Values) => {
    if ("fill" in patch) fillLocked.current = true;
    const next = { ...values, ...patch };
    setValues(next);
    writeUrl(next);
    if (saved) setSaved(false);
  };

  // Shuffle can be taken back, one press at a time, so a good one is never lost.
  const canShuffle = shuffleValues(block, values) !== null;
  const [before, setBefore] = useState<Values[]>([]);
  const shuffle = () => {
    setBefore((all) => [...all.slice(-19), values]);
    update(shuffleValues(block, values) ?? {});
  };
  const unshuffle = () => {
    const previous = before.at(-1);
    if (!previous) return;
    setBefore((all) => all.slice(0, -1));
    update(previous);
  };

  const resetAll = () => {
    const defaults = defaultValues(block);
    if ("fill" in defaults) defaults.fill = siteTheme;
    update(defaults);
    fillLocked.current = false;
  };

  const save = () => {
    const bench = readJson<string[]>(BENCH_KEY, []);
    const settings = readJson<Record<string, string>>(SAVED_KEY, {});
    const ok =
      writeJson(BENCH_KEY, bench.includes(slug) ? bench : [...bench, slug]) &&
      writeJson(SAVED_KEY, { ...settings, [slug]: valuesToQuery(block, values) });
    if (ok) setSaved(true);
  };

  // Voice Edge keeps its effects in the side panel, not in a tab of their own.
  const effectsInPanel = slug === "voice-edge";
  const onStageSwitches = block.props.some(onStage) || Boolean(block.stageFeel);
  const stageTheme = typeof values.fill === "string" ? values.fill : "light";
  const props = allProps ? block.props : block.props.slice(0, PROPS_SHOWN);
  const size = item ? `${item.files.length} files, ${Math.round(item.files.reduce((n, f) => n + f.content.length, 0) / 1024)} KB` : "…";

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6">
      {/* Top bar */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="inline-flex h-10 w-fit items-center gap-2 whitespace-nowrap rounded-full pr-3 pl-2 text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          All blocks
        </Link>
        <div className="max-md:order-last max-md:col-span-2 max-md:justify-self-center">
          <Segmented
            label="View"
            touch
            value={view}
            onChange={setView}
            options={[
              { value: "preview", label: "Preview" },
              ...(block.contexts.length ? [{ value: "context" as const, label: "In context" }] : []),
              ...(slug === "agent-glyph" || slug === "icon-morph" ? [{ value: "anatomy" as const, label: "Anatomy" }] : []),
              ...(!effectsInPanel && block.props.some((p) => p.control?.group === "effects") ? [{ value: "effects" as const, label: "Effects" }] : []),
              { value: "code", label: "Code" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {/* On phones only the icon shows; the name stays for screen readers. */}
          <CopyButton text={() => window.location.href} label="Copy link" className="max-[420px]:w-9 max-[420px]:px-0 max-[420px]:[&>span]:sr-only" />
          <CopyButton
            text={() => (item ? buildPrompt(block, item, values, `${registry.homepage}/r/${slug}.json`) : "")}
            label="Copy prompt"
            variant="outline"
          />
        </div>
      </div>

      {view === "anatomy" ? (
        slug === "icon-morph" ? <IconMorphAnatomy /> : <Anatomy />
      ) : view === "context" ? (
        <section aria-label={`${block.name} in context`} className="mt-5">
          <p className="mb-4 max-w-2xl text-[15px] text-tactile-muted">
            See where {block.name} belongs in a real AI product, on desktop and on a phone. Each scene is live, with the exact props to copy.
          </p>
          <ContextScenes block={block} />
        </section>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {view !== "code" ? (
              <div
                data-theme={stageTheme}
                aria-label={`${block.name} preview`}
                role="region"
                className={`min-h-[560px] rounded-[28px] bg-tactile-bg px-4 py-10 transition-colors lg:sticky lg:top-24 lg:min-h-[min(560px,calc(100dvh-7rem))] ${onStageSwitches ? "flex flex-col" : "grid place-items-center"}`}
              >
                {onStageSwitches ? (
                  <>
                    <div className="grid min-h-0 w-full flex-1 place-items-center">
                      {Live ? <Live {...values} keyboard="page" showHint className="w-full max-w-xl" /> : null}
                    </div>
                    {/* Under the preview, clearly apart from it, like the switch inside AI running status. */}
                    <div className="mt-auto flex flex-col items-center gap-2 pt-14">
                      {block.props.filter(onStage).map((prop) =>
                        prop.control?.kind === "switch" ? (
                          <StageSwitch
                            key={prop.name}
                            label={prop.control.label}
                            value={String(values[prop.name] ?? prop.default)}
                            options={prop.control.options.map((o) => ({ value: String(o.value), label: o.label }))}
                            onChange={(raw) => {
                              const match = prop.control?.kind === "switch" && prop.control.options.find((o) => String(o.value) === raw);
                              if (match) update({ ...match.set, [prop.name]: match.value });
                            }}
                          />
                        ) : null,
                      )}
                      {block.stageFeel && block.presets.length > 0 && (
                        <StageSwitch label="Feel" value={block.presets.find((preset) => Object.entries(preset.values).every(([k, v]) => values[k] === v))?.name ?? ""} options={block.presets.map((preset) => ({ value: preset.name, label: preset.name }))} onChange={(name) => update(block.presets.find((preset) => preset.name === name)?.values ?? {})} />
                      )}
                    </div>
                  </>
                ) : Live ? (
                  <Live {...values} keyboard="page" showHint className="w-full max-w-xl" />
                ) : null}
              </div>
            ) : (
              <CodeView block={block} item={item} values={values} />
            )}
          </div>

          {/* Control panel */}
          <aside
            aria-label={`${block.name} controls`}
            className="flex h-fit flex-col gap-6 rounded-[28px] border border-tactile-line bg-tactile-page p-5 lg:sticky lg:top-24"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-tactile-ink">{block.name}</h2>
              <span className="rounded-full bg-tactile-soft px-2.5 py-0.5 text-xs font-medium text-tactile-muted">
                {block.agentState}
              </span>
            </div>
            <ControlsPanel block={block} values={values} onChange={update} group={view === "effects" ? "effects" : undefined} />
            {effectsInPanel && (
              <section aria-label={`${block.name} effects`} className="flex flex-col gap-4 border-t border-tactile-line pt-5">
                <h3 className="text-sm font-semibold text-tactile-ink">Effects</h3>
                <ControlsPanel block={block} values={values} onChange={update} group="effects" />
              </section>
            )}
            <div className="flex flex-col gap-2">
              {canShuffle && (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={shuffle} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-tactile-line text-sm font-medium text-tactile-ink hover:bg-tactile-soft">
                    <Shuffle size={15} aria-hidden="true" />
                    Shuffle
                  </button>
                  <button type="button" onClick={unshuffle} disabled={before.length === 0} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-tactile-line text-sm font-medium text-tactile-ink hover:bg-tactile-soft disabled:opacity-40">
                    <Undo2 size={15} aria-hidden="true" />
                    Undo shuffle
                  </button>
                </div>
              )}
              <CopyButton
                text={install}
                label="Copy install"
                copiedLabel="Install command copied"
                variant="solid"
                className="h-12! text-[15px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={save}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-tactile-line text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
                >
                  {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                  <span aria-live="polite">{saved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-tactile-line text-sm font-medium text-tactile-ink hover:bg-tactile-soft"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset all
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* About */}
      <section className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-tactile-ink">{block.name}</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-tactile-ink">{block.longDescription}</p>

          <h2 className="mt-8 text-base font-semibold text-tactile-ink">Props</h2>
          <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={`${block.name} props, scrolls sideways`}>
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-tactile-muted">
                <tr className="border-b border-tactile-line">
                  <th scope="col" className="py-2 pr-4 font-medium">Prop</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Default</th>
                  <th scope="col" className="py-2 font-medium">What it does</th>
                </tr>
              </thead>
              <tbody>
                {props.map((p) => (
                  <tr key={p.name} className="border-b border-tactile-line align-top">
                    <td className="tactile-code py-2 pr-4 text-tactile-ink">{p.name}</td>
                    <td className="tactile-code py-2 pr-4 text-tactile-muted">{JSON.stringify(p.default)}</td>
                    <td className="py-2 text-tactile-ink">{p.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.props.length > PROPS_SHOWN && (
            <button
              type="button"
              aria-expanded={allProps}
              onClick={() => setAllProps((v) => !v)}
              className="mt-2 text-sm font-medium text-tactile-muted hover:text-tactile-ink"
            >
              {allProps ? "Show fewer props" : `Show all ${block.props.length} props`}
            </button>
          )}
        </div>

        <dl className="flex h-fit flex-col text-sm">
          {[
            ["Agent state", block.agentState],
            ["Gesture", block.gesture],
            ["Size", size],
            ["Keyboard", block.keyboard],
            ["Reduced motion", block.reducedMotion],
            ["Licence", block.free ? `${block.license}, free` : block.license],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-tactile-line py-2.5 last:border-0">
              <dt className="text-tactile-muted">{k}</dt>
              <dd className="text-right text-tactile-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
