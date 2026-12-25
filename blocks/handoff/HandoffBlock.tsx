"use client";

import { useState } from "react";
import { useReducedMotion } from "motion/react";
import Handoff from "./Handoff";
import { STORIES, type Story } from "./stories";
import { tokens, ui } from "./styles";
import { useHandoffDemo } from "./useHandoffDemo";

interface Props {
  fill?: "light" | "dark";
  /** Who does the work: a product team, or a trip. */
  story?: Story["id"];
  /** "auto" plays the loop on the wall until you touch it. */
  play?: "auto" | "off";
  compact?: boolean;
  /** Stack helpers as rows, as on a phone. */
  stacked?: boolean;
  className?: string;
}

/** The demo: pretend agents that ask a question, fail once and finish. */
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
  const [touched, setTouched] = useState(false);
  const autoplay = compact && play === "auto" && !touched && !reduced;
  const demo = useHandoffDemo(story, { autoplay, still: compact && reduced && !touched });
  const takeOver = () => {
    if (compact) setTouched(true);
  };

  return (
    <div onPointerDownCapture={takeOver} onKeyDownCapture={takeOver} data-playing={autoplay ? "true" : undefined} style={tokens(fill)} className="flex flex-col gap-2 text-(--h-ink)">
      <Handoff
        fill={fill}
        stacked={stacked}
        title={story.title}
        helpers={demo.helpers}
        onAnswer={demo.answer}
        onSend={demo.send}
        onStop={demo.stop}
        onRetry={demo.retry}
        available={demo.available}
        onAdd={compact ? undefined : (who, task) => demo.add(who.id, task)}
        autoOpen={!compact}
      />
      {!compact && demo.done && (
        <button type="button" onClick={demo.restart} className={`${ui.soft} self-center`}>
          Run again
        </button>
      )}
    </div>
  );
}
