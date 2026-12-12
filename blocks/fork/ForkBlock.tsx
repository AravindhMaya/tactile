"use client";

import ForkChat from "./ForkChat";
import { STORIES, type StoryId } from "./stories";
import type { ForkLook } from "./types";

interface Props {
  fill?: "light" | "dark";
  /** The conversation to show: a trip, a dinner, an email reply or a summary. */
  story?: StoryId;
  /** How each question looks. "auto" lets its data decide. */
  look?: ForkLook | "auto";
  /** "auto" plays the loop on the wall until you touch it. */
  play?: "auto" | "off";
  compact?: boolean;
  /** Fill the height of the parent. Used in the in-context chat screens. */
  full?: boolean;
  /** Phone layout. Left out, it follows the screen width. */
  phone?: boolean;
  /** Start with this many questions already answered, so the chat has history. */
  start?: number;
}

/** The demo: a pretend agent that asks clarifying questions, one after another. */
export default function ForkBlock({ fill, story = "trip", look = "auto", play = "auto", compact = false, full = false, start = 0, phone }: Props) {
  const chosen = STORIES[story] ?? STORIES.trip;
  return (
    <div data-theme={fill} className={`w-full min-w-0 text-tactile-ink ${compact || full ? "px-1" : "mx-auto max-w-[480px] pt-4"} ${full ? "h-full min-h-0 overflow-hidden px-4 py-3" : ""}`}>
      <ForkChat key={chosen.id} story={chosen} look={look} fill={fill} compact={compact} full={full} play={play} start={start} phone={phone} />
    </div>
  );
}
