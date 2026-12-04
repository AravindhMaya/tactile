"use client";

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
        <div className="border-b border-tactile-line px-4 py-3">
          <p className="text-sm font-semibold text-tactile-ink">{scene.heading}</p>
          {scene.caption && <p className="text-xs text-tactile-muted">{scene.caption}</p>}
        </div>
        <div className="min-h-0 flex-1">{live}</div>
      </div>
    );
    if (scene.scene === "app") return screen;
    return (
      <div className="flex h-full justify-center bg-tactile-bg pt-4">
        <div className="h-full w-full max-w-[320px] overflow-hidden rounded-t-[36px] border border-b-0 border-tactile-line bg-tactile-card pt-2">{screen}</div>
      </div>
    );
  }

  if (scene.scene === "chat") {
    return (
      <div className="flex h-full flex-col justify-end gap-3 bg-tactile-bg p-4 text-sm">
        {scene.lead && (
          <p className="max-w-[85%] self-end rounded-[16px_16px_4px_16px] bg-tactile-ink px-3 py-2 text-tactile-page">{scene.lead}</p>
        )}
        <div className="rounded-[20px] bg-tactile-card p-3">
          {scene.caption && <p className="px-1 pb-1 text-tactile-muted">{scene.caption}</p>}
          {live}
        </div>
      </div>
    );
  }

  if (scene.scene === "dialog") {
    return (
      <div data-theme="dark" className="grid h-full place-items-center bg-tactile-bg p-4">
        <div role="dialog" aria-label={scene.heading} className="w-full rounded-[24px] bg-tactile-card p-4 text-tactile-ink">
          {scene.heading && <p className="text-base font-semibold">{scene.heading}</p>}
          {scene.caption && <p className="mt-1 text-sm text-tactile-muted">{scene.caption}</p>}
          <div className="mt-2">{live}</div>
          {scene.action && (
            <button
              type="button"
              className="mt-2 h-11 w-full rounded-full bg-tactile-ink text-sm font-medium text-tactile-page"
            >
              {scene.action}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid h-full place-items-center bg-tactile-bg p-4">
      <div className="flex w-full max-w-[300px] flex-col items-center gap-2 rounded-[36px] border border-tactile-line bg-tactile-page px-2 py-6">
        {scene.caption && <p className="text-xs text-tactile-muted">{scene.caption}</p>}
        {live}
      </div>
    </div>
  );
}

/** The block inside real AI-product moments, each with the exact props to copy. */
export default function ContextScenes({ block }: { block: Block }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {block.contexts.map((scene) => {
        const recipe = recipeFor(block, scene);
        return (
          <article key={scene.title} aria-label={scene.title} className="flex flex-col rounded-[28px] bg-tactile-bg p-2">
            <div className={`overflow-hidden rounded-[22px] ${scene.scene.startsWith("app") ? "h-[560px]" : "h-[480px]"}`}>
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
