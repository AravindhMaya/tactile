"use client";

import { useRef } from "react";
import Intake, { type ItemKind } from "./Intake";
import { toKind, WORDS } from "./logic";
import { MATERIALS, TOTAL } from "./sample";
import { Sheet } from "./Sheet";
import { ui } from "./styles";
import type { Problem } from "./demo";
import { useIntakeDemo } from "./useIntakeDemo";

interface Props {
  fill?: "light" | "dark";
  /** What the agent is going through. */
  kind?: ItemKind;
  /** Real pictures, or a plain icon for every sheet. */
  sheets?: "image" | "icon";
  size?: number;
  speed?: number;
  /** How many items can't be used: none, one or six. */
  problem?: Problem;
  /** The × that ends the reading. */
  closable?: boolean;
  /** Starts with the person's message, and the first sheet leaves from the file in it. */
  chat?: boolean;
  /** The wall tile: plays on its own and loops. */
  compact?: boolean;
  className?: string;
}

/** The demo: an agent goes through 24 things and some of them can't be used. */
export default function IntakeBlock(props: Props) {
  // A new subject or a new problem starts the story again.
  return <Story key={`${props.kind}-${props.problem}`} {...props} />;
}

function Story({ fill, kind: asked, sheets = "image", size, speed = 100, problem = "one", closable = true, chat = false, compact = false, className = "" }: Props) {
  const kind = toKind(asked);
  const material = MATERIALS[kind];
  const demo = useIntakeDemo({ kind, problem, speed, loop: compact });
  const file = useRef<HTMLSpanElement>(null);
  const [point, reason] = demo.answer;

  return (
    // The height is held, so the stage around the block never moves while the answer is written.
    <div ref={demo.box} data-theme={fill} className={`@container mx-auto w-full max-w-[440px] text-tactile-ink ${className}`}>
      <div className={chat ? "min-h-[392px] @[400px]:min-h-[290px]" : "min-h-[306px] @[400px]:min-h-[252px]"}>
        {chat && (
          <div className="mb-2 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2.5 rounded-[18px] bg-tactile-soft py-1.5 pr-4 pl-2.5">
              <span ref={file}>
                <Sheet image={sheets === "image" ? demo.items[0]?.image : undefined} kind={kind} width={24} />
              </span>
              <p className="m-0 min-w-0 text-[13px] leading-snug">
                <span className="block truncate font-medium">{material.file}</span>
                <span className="text-tactile-muted">
                  {TOTAL} {WORDS[kind].many}
                </span>
              </p>
            </div>
            <p className="m-0 max-w-[85%] rounded-[18px_18px_6px_18px] bg-tactile-soft px-3 py-2 text-[13px]">{material.ask}</p>
          </div>
        )}
        <Intake
          key={demo.round}
          items={demo.items}
          title={material.file.replace(/\.\w+$/, "")}
          kind={kind}
          sheets={sheets}
          size={size}
          fill={fill}
          ready={demo.ready}
          from={chat ? file : undefined}
          onFix={demo.fix}
          onFixAll={demo.fixAll}
          onLeaveOut={demo.leaveOut}
          onUndo={demo.undo}
          onClose={closable && !compact ? demo.close : undefined}
          closed={demo.closed}
          onRestart={demo.startAgain}
          action={
            !compact &&
            !chat && (
              <button type="button" aria-label="Replay" onClick={demo.restart} className={ui.icon}>
                <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 3v4h4M3.8 7A6 6 0 1 1 3 10.5" />
                </svg>
              </button>
            )
          }
        >
          {point && (
            <p className={`m-0 pt-1 leading-normal text-pretty ${chat ? "text-[13px]" : "text-[15px]"}`}>
              <span className="block font-semibold">{point}</span>
              <span className="mt-1.5 block">{reason}</span>
            </p>
          )}
        </Intake>
      </div>
    </div>
  );
}
