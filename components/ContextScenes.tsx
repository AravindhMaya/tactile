"use client";

import { ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { blockComponents } from "@/blocks";
import CopyButton from "@/components/CopyButton";
import { propToJsx, type Block, type ContextScene } from "@/lib/blocks";
import { useSiteTheme } from "@/lib/theme";

export function recipeFor(block: Block, scene: ContextScene) {
  const attrs = Object.entries(scene.props).map(([k, v]) => propToJsx(k, v));
  return `<${block.component} ${attrs.join(" ")} />`;
}

function Scene({ block, scene }: { block: Block; scene: ContextScene }) {
  const Live = blockComponents[block.slug];
  const theme = useSiteTheme();
  if (!Live) return null;
  // Scenes follow the site mode unless the recipe sets its own fill (the dialog is always dark).
  const live = <Live fill={theme} {...scene.props} {...scene.demo} keyboard="self" className="w-full" />;

  // A whole product screen: a title bar, then the block as the conversation itself.
  if (scene.scene === "app" || scene.scene === "app-phone") {
    const screen = (
      <div className="flex h-full min-h-0 w-full flex-col bg-tactile-card">
        <TitleBar title={scene.heading} subtitle={scene.caption} />
        <div className="min-h-0 flex-1">{live}</div>
      </div>
    );
    return scene.scene === "app" ? screen : <Phone>{screen}</Phone>;
  }

  if (scene.scene === "dialog") {
    // The product stays visible, dimmed, so it is clear what the dialog interrupted.
    return (
      <div className="relative h-full">
        <div aria-hidden="true" inert className="h-full">
          <Screen scene={scene} />
        </div>
        <div data-theme="dark" className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] place-items-center justify-items-center bg-black/55 p-4">
          <div role="dialog" aria-label={scene.heading} className="w-full max-w-[360px] rounded-[24px] border border-tactile-line bg-tactile-card p-4 text-tactile-ink">
            {scene.heading && <p className="text-base font-semibold">{scene.heading}</p>}
            {scene.caption && <p className="mt-1 text-sm text-tactile-muted">{scene.caption}</p>}
            <div className="mt-2">{live}</div>
            {scene.action && (
              <button type="button" className="mt-2 h-11 w-full rounded-full bg-tactile-ink text-sm font-medium text-tactile-page">
                {scene.action}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const screen = <Screen scene={scene}>{live}</Screen>;
  return scene.scene === "phone" ? <Phone>{screen}</Phone> : screen;
}

function TitleBar({ title, subtitle }: { title?: string; subtitle?: string }) {
  return (
    <div className="border-b border-tactile-line px-4 py-3">
      <p className="text-sm font-semibold text-tactile-ink">{title}</p>
      {subtitle && <p className="text-xs text-tactile-muted">{subtitle}</p>}
    </div>
  );
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full justify-center bg-tactile-bg pt-4">
      <div className="h-full w-full max-w-[320px] overflow-hidden rounded-t-[36px] border border-b-0 border-tactile-line bg-tactile-card pt-2">{children}</div>
    </div>
  );
}

function Bubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  return role === "user" ? (
    <p className="max-w-[85%] shrink-0 self-end rounded-[18px_18px_6px_18px] bg-tactile-soft px-3 py-2">{text}</p>
  ) : (
    <p className="shrink-0">{text}</p>
  );
}

/** A chat app: title bar, conversation pinned to the bottom, reply box. The block sits in the latest turn. */
function Screen({ scene, children }: { scene: ContextScene; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-tactile-card text-[13px] leading-[1.55] text-tactile-ink">
      <TitleBar title={scene.app?.title} subtitle={scene.app?.subtitle} />
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden px-4 py-3">
        {/* Older turns are quieter, so the eye lands on the block. */}
        {scene.before && (
          <div className="flex min-h-0 flex-col justify-end gap-3 overflow-hidden opacity-45 [mask-image:linear-gradient(to_bottom,transparent,#000_40px)]">
            {scene.before.map((m) => <Bubble key={m.text} {...m} />)}
          </div>
        )}
        {scene.lead && <Bubble role="user" text={scene.lead} />}
        {scene.reply && <Bubble role="assistant" text={scene.reply} />}
        {children && <div className="shrink-0">{children}</div>}
      </div>
      {!scene.composer && (
        <div aria-hidden="true" className="mx-3 mb-3 flex h-12 shrink-0 items-center justify-between rounded-full border border-tactile-line pr-1.5 pl-4 text-tactile-muted">
          <span>Reply</span>
          <span className="grid size-9 place-items-center rounded-full bg-tactile-ink text-tactile-card opacity-25">
            <ArrowUp size={17} />
          </span>
        </div>
      )}
    </div>
  );
}

/** The block inside real AI-product moments, each with the exact props to copy. */
export default function ContextScenes({ block }: { block: Block }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 xl:grid-cols-3">
      {block.contexts.map((scene) => {
        const recipe = recipeFor(block, scene);
        return (
          <article key={scene.title} aria-label={scene.title} className="flex flex-col rounded-[28px] bg-tactile-bg p-2">
            <div className={`overflow-hidden rounded-[22px] h-[560px]`}>
              <Scene block={block} scene={scene} />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <h3 className="text-base font-semibold text-tactile-ink">{scene.title}</h3>
              <p className="text-sm text-tactile-muted">{scene.description}</p>
              <pre data-recipe className="tactile-code rounded-2xl bg-tactile-card p-3 break-words whitespace-pre-wrap text-tactile-ink">
                <code>{recipe}</code>
              </pre>
              <CopyButton text={recipe} label="Copy recipe" variant="outline" className="mt-auto self-start bg-tactile-card" />
            </div>
          </article>
        );
      })}
    </div>
  );
}
