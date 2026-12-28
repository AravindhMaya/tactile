"use client";

import { ArrowUp } from "lucide-react";
import { useState, type ReactNode } from "react";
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
        <div className="mx-auto min-h-0 w-full max-w-[640px] flex-1">{live}</div>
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
          <div role="dialog" aria-label={scene.heading} className="w-full max-w-[360px] rounded-[24px] border border-tactile-line bg-tactile-card p-4 text-tactile-ink sm:max-w-[400px]">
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
      <div className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col justify-end gap-3 overflow-hidden px-4 py-3">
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
        <div aria-hidden="true" className="mx-auto mb-3 flex h-12 w-[calc(100%-1.5rem)] max-w-[536px] shrink-0 items-center justify-between rounded-full border border-tactile-line pr-1.5 pl-4 text-tactile-muted">
          <span>Reply</span>
          <span className="grid size-9 place-items-center rounded-full bg-tactile-ink text-tactile-card opacity-25">
            <ArrowUp size={17} />
          </span>
        </div>
      )}
    </div>
  );
}

const isPhone = (scene: ContextScene) => scene.scene === "phone" || scene.scene === "app-phone";

/** A desktop window around the scene. Below 640px the bar is dropped: a phone has no window. */
function Window({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-tactile-line bg-tactile-card">
      <div aria-hidden="true" className="flex h-9 shrink-0 items-center gap-1.5 border-b border-tactile-line px-4 max-sm:hidden">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 rounded-full bg-tactile-line" />
        ))}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

/** The block inside real AI-product moments, each with the exact props to copy. */
export default function ContextScenes({ block }: { block: Block }) {
  const choice = block.contextOptions;
  const [picked, setPicked] = useState(choice?.options[0]?.value);
  const option = choice?.options.find((o) => o.value === picked);
  const scenes = block.contexts.map((s) =>
    choice && option ? { ...s, ...option.scene, scene: s.scene, props: { ...s.props, [choice.prop]: option.value } } : s,
  );

  return (
    <>
    {choice && (
      <div role="group" aria-label={choice.label} className="mx-auto mb-4 grid w-fit grid-cols-3 gap-0.5 rounded-[18px] bg-tactile-soft p-0.5 sm:flex sm:rounded-full">
        {choice.options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === picked}
            onClick={() => setPicked(o.value)}
            className={`h-8 cursor-pointer rounded-full px-3.5 text-[13px] font-medium outline-offset-2 outline-tactile-ink focus-visible:outline-2 ${o.value === picked ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    )}
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
      {scenes.map((scene, index) => {
        const recipe = recipeFor(block, scene);
        return (
          <article key={`${index}:${picked ?? ""}`} aria-label={scene.title} className={`flex min-w-0 flex-col rounded-[28px] bg-tactile-bg p-2 ${isPhone(scene) ? "" : "lg:col-span-2"}`}>
            <div className={`overflow-hidden rounded-[22px] ${scene.tall ? "h-[800px]" : "h-[560px]"}`}>
              {isPhone(scene) ? (
                <Scene block={block} scene={scene} />
              ) : (
                // Inset, so the window reads as a window and not as the whole card.
                <div className="h-full sm:px-6 sm:py-8 lg:px-12 lg:py-10">
                  <Window>
                    <Scene block={block} scene={scene} />
                  </Window>
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <h3 className="text-base font-semibold text-tactile-ink">
                <span className="font-medium text-tactile-muted">{isPhone(scene) ? "Phone" : "Desktop"} · </span>
                {scene.title === "On a phone" ? "On the go" : scene.title}
              </h3>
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
    </>
  );
}
