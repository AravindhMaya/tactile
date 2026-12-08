import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { registry } from "@/lib/blocks";

export const metadata: Metadata = { title: "Docs" };

/** Read at build time, so the page always shows the file that CI typechecks. */
const recipe = (file: string) => readFileSync(join(process.cwd(), "recipes/ai-sdk", file), "utf8");

function Code({ children }: { children: string }) {
  return (
    <pre className="tactile-code mt-3 overflow-x-auto rounded-2xl border border-tactile-line bg-tactile-bg p-4 text-tactile-ink">
      <code>{children}</code>
    </pre>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-tactile-line py-8">
      <h2 className="flex items-baseline gap-3 text-xl font-semibold text-tactile-ink">
        <span className="text-sm font-medium text-tactile-muted tabular-nums">{n}</span>
        {title}
      </h2>
      <div className="mt-3 text-[15px] leading-relaxed text-tactile-ink">{children}</div>
    </section>
  );
}

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-tactile-ink">Install a block</h1>
      <p className="mt-2 text-tactile-muted">
        Every block is plain React and TypeScript you own. Pick the quick way or the by-hand way.
      </p>

      <section className="border-t border-tactile-line py-8">
        <h2 className="text-xl font-semibold text-tactile-ink">Which block do I need?</h2>
        <ul className="mt-3 flex flex-col gap-2 text-[15px] text-tactile-ink">
          {registry.blocks.map((b) => (
            <li key={b.slug}>
              <span className="text-tactile-muted">{b.agentState}: </span>
              <Link href={`/blocks/${b.slug}`} className="font-medium underline">{b.name}</Link>. {b.description}
            </li>
          ))}
        </ul>
      </section>

      <Step n={1} title="Requirements">
        <p>
          A React 19 app (Next.js App Router works out of the box) with Tailwind CSS v4 and the{" "}
          <code className="tactile-code">@/*</code> import alias.
        </p>
      </Step>

      <Step n={2} title="Quick: with shadcn">
        <p>The CLI installs the dependencies, writes the files and adds the design tokens to your global CSS. In an app that has never used shadcn, it first asks to create <code className="tactile-code">components.json</code>: answer yes.</p>
        <Code>{`npx shadcn@latest add ${registry.homepage}/r/tick.json`}</Code>
        <p className="mt-3 text-sm text-tactile-muted">
          Every block is listed at <a className="underline" href="/r/registry.json">/r/registry.json</a>; each has its own{" "}
          <code className="tactile-code">/r/&lt;slug&gt;.json</code>.
        </p>
      </Step>

      <Step n={3} title="By hand">
        <p>Install the dependencies, then open the block, switch to Code and copy each file into one folder.</p>
        <Code>npm install motion lucide-react</Code>
        <p className="mt-3">
          Or press <span className="font-medium">Copy prompt</span> on the block page: it copies the licence, the
          file paths, the install command, every file and the CSS tokens in one go — ready to paste into an AI
          coding assistant.
        </p>
      </Step>

      <Step n={4} title="Map the tokens">
        <p>
          Blocks read a small set of CSS variables: <code className="tactile-code">--tactile-bg</code>,{" "}
          <code className="tactile-code">--tactile-ink</code>, <code className="tactile-code">--tactile-muted</code>,
          plus card, line, soft, hover and focus. Point them at your own design system to make a block feel native:
        </p>
        <Code>{`:root {
  --tactile-ink: var(--foreground);
  --tactile-card: var(--card);
  --tactile-line: var(--border);
}`}</Code>
        <p className="mt-3">
          Dark mode follows <code className="tactile-code">data-theme=&quot;dark&quot;</code> on any ancestor, so a
          block can be dark inside a light page.
        </p>
      </Step>

      <Step n={5} title="Use it">
        <Code>{`import Tick from "@/components/tick/Tick";

export default function Page() {
  return <Tick fill="light" bounce={45} stagger={45} />;
}`}</Code>
        <p className="mt-3">
          Tune it live on <Link href="/blocks/tick" className="underline">the Tick page</Link> — the Usage snippet
          updates as you move the controls.
        </p>
      </Step>

      <Step n={6} title="Wire it to your app">
        <p>
          Most blocks play a demo until you give them data. On a block page, open <span className="font-medium">Code</span>{" "}
          and copy <span className="font-medium">In your app</span>. That is the version that uses your data.
        </p>
      </Step>

      <Step n={7} title="Recipe: approve tool calls with the AI SDK">
        <p>A chat that asks before a tool runs. Install Approval Bar, then add these two files. Written for AI SDK 7.</p>
        <Code>npm install ai @ai-sdk/react zod</Code>
        <Code>{recipe("route.ts")}</Code>
        <Code>{recipe("Chat.tsx")}</Code>
        <p className="mt-3 text-sm text-tactile-muted">
          Set <code className="tactile-code">AI_MODEL</code> and your provider key. Check who may approve on your server.
        </p>
      </Step>

      <p className="border-t border-tactile-line pt-8 text-sm text-tactile-muted">All blocks are free under MIT.</p>
    </div>
  );
}
