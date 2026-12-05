import { RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { SideMessage } from "./useThreads";

function Thinking() {
  const reduced = useReducedMotion();
  return (
    <span className="flex h-6 items-center gap-1">
      <span className="sr-only">Thinking</span>
      {[0, 1, 2].map((i) => (
        <motion.i key={i} aria-hidden className="size-1.5 rounded-full bg-(--s-muted)" animate={reduced ? undefined : { opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}

function Reply({ message, onRetry }: { message: SideMessage; onRetry?: () => void }) {
  const { status, text } = message;
  if (status === "thinking") return <Thinking />;
  return (
    <div>
      {text && (
        <p className="whitespace-pre-wrap">
          {text}
          {status === "streaming" && <span aria-hidden className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-0.5 bg-(--s-ink)" />}
        </p>
      )}
      {(status === "error" || status === "stopped") && (
        <div className="flex items-center gap-2 text-[13px] text-(--s-muted)">
          <span>{status === "error" ? "Couldn’t get a reply." : "Stopped."}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-(--s-soft) px-3 font-medium text-(--s-ink) outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
              <RotateCcw size={13} aria-hidden />
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface Props {
  messages: SideMessage[];
  /** Where to reopen. Undefined means at the newest message. */
  scroll?: number;
  onScroll: (scroll: number | undefined) => void;
  onRetry: () => void;
  /** Do not announce, for a preview that plays by itself. */
  quiet?: boolean;
}

/** The side thread's messages. Follows new text unless the reader has scrolled up. */
export function SideLog({ messages, scroll, onScroll, onRetry, quiet }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const follow = useRef(scroll === undefined);
  const count = useRef(messages.length);
  const last = messages.at(-1);
  useEffect(() => {
    if (ref.current && scroll !== undefined) ref.current.scrollTop = scroll;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // A new question brings the log back to the bottom.
    if (count.current !== messages.length) follow.current = true;
    count.current = messages.length;
    if (ref.current && follow.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages.length, last?.text, last?.status]);

  return (
    <div
      ref={ref}
      role="log"
      aria-live={quiet ? "off" : undefined}
      aria-label="Side thread"
      // Announce each reply once it has finished, not word by word.
      aria-busy={last?.status === "thinking" || last?.status === "streaming"}
      tabIndex={0}
      onScroll={(e) => {
        const el = e.currentTarget;
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        onScroll(follow.current ? undefined : el.scrollTop);
      }}
      className="flex min-h-12 flex-col gap-2 overflow-y-auto px-2 outline-(--s-ink) focus-visible:outline-2"
    >
      {messages.map((m) =>
        m.role === "user" ? (
          <p key={m.id} className="max-w-[85%] shrink-0 self-end rounded-[18px_18px_6px_18px] bg-(--s-soft) px-3 py-1.5 whitespace-pre-wrap">{m.text}</p>
        ) : (
          <div key={m.id} className="shrink-0">
            <Reply message={m} onRetry={m === last ? onRetry : undefined} />
          </div>
        ),
      )}
    </div>
  );
}
