"use client";

import { toJob, type JobName } from "./sample";
import StopLine from "./StopLine";
import { ui, tokens } from "./styles";
import { useStopLineDemo } from "./useStopLineDemo";

interface Props {
  fill?: "light" | "dark";
  /** Which made-up job to play. */
  job?: JobName;
  list?: "unusual" | "all";
  grip?: "always" | "hover";
  speed?: number;
  /** Starts with the person's message, for a chat screen. */
  chat?: boolean;
  /** The wall tile: plays on its own and loops. */
  compact?: boolean;
  className?: string;
}

/** The demo: an agent works through a plan and really does wait at the line. */
export default function StopLineBlock(props: Props) {
  // A new job starts the story again.
  return <Story key={props.job} {...props} />;
}

function Story({ fill, job: name, list, grip, speed = 100, chat = false, compact = false, className = "" }: Props) {
  const job = toJob(name);
  const demo = useStopLineDemo({ job, speed: Math.max(25, Number(speed) || 100), loop: compact });
  return (
    // The height is held, so nothing around the block moves when the check opens.
    <div ref={demo.box} style={tokens(fill)} className={`mx-auto grid min-h-[480px] w-full max-w-[420px] text-(--s-ink) ${chat ? "content-end" : "content-center"} ${className}`}>
      {chat && <p className="m-0 mb-2.5 max-w-[85%] justify-self-end rounded-[18px_18px_6px_18px] bg-(--s-soft) px-3 py-2 text-[13px]">{job.ask}</p>}
      <div className={`flex items-center justify-between gap-2 ${chat ? "mb-1.5 min-h-6" : "mb-2 min-h-8"}`}>
        <p className={`m-0 ${chat ? "text-[13px]" : "text-[14px]"} text-pretty`}>{demo.say}</p>
        {!compact && !chat && (
          <button type="button" aria-label="Replay" onClick={demo.restart} className={ui.icon}>
            <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 3v4h4M3.8 7A6 6 0 1 1 3 10.5" />
            </svg>
          </button>
        )}
      </div>
      <StopLine key={demo.round} steps={demo.steps} stop={demo.stop} onStop={demo.setStop} items={demo.items} onLeaveOut={demo.leaveOut} list={list} grip={grip} fill={fill} />
    </div>
  );
}
