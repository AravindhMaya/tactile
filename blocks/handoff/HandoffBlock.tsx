"use client";

import { useReducedMotion } from "motion/react";
import Handoff from "./Handoff";
import { STORIES, type Story } from "./stories";
import { tokens, ui } from "./styles";
import { useHandoffDemo } from "./useHandoffDemo";

interface Props {
  fill?: "light" | "dark";
  /** Who does the work: a product team, or a trip. */
  story?: Story["id"];
  /** "auto" loops on the wall. */
  play?: "auto" | "off";
  compact?: boolean;
  /** Stack helpers as rows, as on a phone. */
  stacked?: boolean;
  className?: string;
}

/** The demo: pretend agents working side by side, one of which asks you something and one of which fails once. */
export default function HandoffBlock({ story = "team", fill, className = "", ...rest }: Props) {
  const chosen = STORIES[story] ?? STORIES.team;
  return (
    <div data-theme={fill} className={`mx-auto w-full min-w-0 max-w-[440px] ${className}`}>
      <Demo key={chosen.id} story={chosen} fill={fill} {...rest} />
    </div>
  );
}

function Demo({ story, fill, play = "auto", compact = false, stacked }: Omit<Props, "story"> & { story: Story }) {
  const reduced = Boolean(useReducedMotion());
  const demo = useHandoffDemo(story, { autoplay: compact && play === "auto" && !reduced, still: compact && reduced });

  return (
    <div style={tokens(fill)} className="flex flex-col gap-2 text-(--h-ink)">
      <Handoff key={demo.round} intro={!(compact && reduced)} fill={fill} stacked={stacked} title={story.title} helpers={compact ? demo.helpers.map((h) => ({ ...h, report: undefined })) : demo.helpers} onAnswer={compact ? undefined : demo.reply} onSkip={(id) => demo.reply(id, "my best guess")} onRetry={compact ? undefined : demo.retry} onStop={compact ? undefined : demo.stop} />
      {!compact && demo.done && (
        <button type="button" onClick={demo.restart} className={`${ui.soft} self-center`}>
          Run again
        </button>
      )}
    </div>
  );
}
