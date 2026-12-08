"use client";

import { useState, type ReactNode } from "react";
import CopyButton from "@/components/CopyButton";
import { registry, type Block, type Values } from "@/lib/blocks";
import { importPathFor, usageSnippet, type RegistryItem } from "@/lib/prompt";

function Section({ id, title, copy, children }: { id: string; title: string; copy: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="text-base font-semibold text-tactile-ink">
          {title}
        </h2>
        <CopyButton text={copy} label={`Copy ${title.toLowerCase()}`} variant="outline" />
      </div>
      {children}
    </section>
  );
}

function Code({ children, label }: { children: string; label?: string }) {
  return (
    <pre
      aria-label={label}
      data-code
      className="tactile-code max-h-[28rem] overflow-auto rounded-2xl border border-tactile-line bg-tactile-page p-4 text-tactile-ink"
    >
      <code>{children}</code>
    </pre>
  );
}

export default function CodeView({ block, item, values }: { block: Block; item: RegistryItem | null; values: Values }) {
  const [file, setFile] = useState(0);
  const shadcn = `npx shadcn@latest add ${registry.homepage}/r/${block.slug}.json`;
  const manual = `npm install ${block.dependencies.join(" ")}`;
  const install = `${shadcn}`;
  const usage = item ? usageSnippet(block, values, importPathFor(item, block.component)) : "";
  const how = block.howItWorks.join("\n\n");
  const current = item?.files[file];

  return (
    <div className="flex flex-col gap-10 rounded-3xl bg-tactile-bg p-5 sm:p-8">
      <Section id="code-install" title="Install" copy={install}>
        <Code label="Install with shadcn">{install}</Code>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-tactile-muted">Or by hand: install the dependencies, then copy the files below.</p>
          <CopyButton text={manual} label="Copy command" />
        </div>
        <Code label="Install dependencies">{manual}</Code>
      </Section>

      <Section id="code-in-app" title="In your app" copy={block.inApp}>
        <p className="text-sm text-tactile-muted">Start here: the block wired to your own data.</p>
        <Code label="In your app">{block.inApp}</Code>
      </Section>

      <Section id="code-usage" title="Usage" copy={usage}>
        <p className="text-sm text-tactile-muted">The demo on this site, with the controls you have set. It runs on sample data.</p>
        <Code label="Usage">{usage || "Loading…"}</Code>
      </Section>

      <Section id="code-code" title="Code" copy={current?.content ?? ""}>
        {item ? (
          <>
            <div role="tablist" aria-label="Files" className="flex flex-wrap gap-2">
              {item.files.map((f, i) => (
                <button
                  key={f.target}
                  type="button"
                  role="tab"
                  aria-selected={i === file}
                  onClick={() => setFile(i)}
                  className={`h-9 rounded-full border px-3 text-sm font-medium ${
                    i === file
                      ? "border-tactile-ink bg-tactile-ink text-tactile-page"
                      : "border-tactile-line text-tactile-ink hover:bg-tactile-page"
                  }`}
                >
                  {f.target.split("/").pop()}
                </button>
              ))}
            </div>
            <p className="text-sm text-tactile-muted">{current?.target}</p>
            <Code label={current?.target}>{current?.content ?? ""}</Code>
          </>
        ) : (
          <Code>Loading…</Code>
        )}
      </Section>

      <Section id="code-how" title="How it works" copy={how}>
        <div className="flex max-w-prose flex-col gap-3 text-[15px] leading-relaxed text-tactile-ink">
          {block.howItWorks.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </Section>
    </div>
  );
}
