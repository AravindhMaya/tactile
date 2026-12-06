import { Minus, Trash2, ArrowUp, Square } from "lucide-react";
import { useRef, type KeyboardEvent, type RefObject, useEffect } from "react";
import { FloatingFrame, SheetFrame } from "./Frames";
import { SideLog } from "./SideLog";
import { useIsNarrow, useOutsideClick } from "./useLayout";
import { isBusy, type SideThread } from "./useThreads";

const CHIPS = ["Explain simply", "Give an example", "Why does it matter?"];

export type Layout = "auto" | "floating" | "sheet";

interface Props {
  layout: Layout;
  /** False for a preview note that nobody opened. */
  byReader: boolean;
  /** Leave out the quick chips, for short panels. */
  compact: boolean;
  rootRef: RefObject<HTMLElement | null>;
  thread: SideThread;
  onDraft: (text: string) => void;
  onAsk: (text: string) => void;
  onStop: () => void;
  onRetry: () => void;
  onDelete: () => void;
  onScroll: (scroll: number | undefined) => void;
  /** `refocus` is false when the reader clicked elsewhere, so focus stays there. */
  onMinimize: (refocus: boolean) => void;
}

/** The side chat. Not modal: the main conversation stays readable and scrollable. */
export function SideWindow({ layout, byReader, compact, rootRef, thread, onDraft, onAsk, onStop, onRetry, onScroll, onDelete, onMinimize }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const phone = useIsNarrow();
  const narrow = layout === "auto" ? phone : layout === "sheet";
  const busy = isBusy(thread);
  const Frame = narrow ? SheetFrame : FloatingFrame;
  useOutsideClick(ref, (target) => {
    // A preview note stays put when the reader clicks elsewhere on the page.
    if (byReader || rootRef.current?.contains(target)) onMinimize(false);
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    onMinimize(true);
  };
  return (
    <Frame takeFocus={byReader} frameRef={ref} rootRef={rootRef} anchor={thread.anchor} onKeyDown={onKey} onDismiss={() => onMinimize(true)}>
      <div className="flex shrink-0 items-center justify-between pl-2">
        <span className="text-[13px] font-semibold">Lookup</span>
        {/* Touch screens have no hover, so delete lives here for them. */}
        <button type="button" onClick={onDelete} aria-label="Delete note" className="mr-2 ml-auto hidden size-8 cursor-pointer in-data-sheet:size-11 place-items-center rounded-full bg-(--s-soft) outline-offset-2 outline-(--s-ink) focus-visible:outline-2 pointer-coarse:grid @max-[520px]:grid">
          <Trash2 size={14} aria-hidden />
        </button>
        <button type="button" onClick={() => onMinimize(true)} aria-label="Minimize" className="grid size-8 cursor-pointer place-items-center rounded-full bg-(--s-soft) in-data-sheet:size-11 outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
          <Minus size={15} aria-hidden />
        </button>
      </div>
      <blockquote className="mx-2 line-clamp-2 shrink-0 border-l-2 border-(--s-line) pl-2.5 text-[13px] text-(--s-muted)">{thread.anchor.quote}</blockquote>
      {thread.messages.length > 0 && <SideLog quiet={!byReader} messages={thread.messages} scroll={thread.scroll} onScroll={onScroll} onRetry={onRetry} />}
      <div className="flex shrink-0 flex-wrap gap-1.5 in-data-short:hidden">
        {!compact && CHIPS.map((chip) => (
          <button key={chip} type="button" disabled={busy} onClick={() => onAsk(chip)} className="h-8 cursor-pointer in-data-sheet:h-10 disabled:cursor-default disabled:opacity-40 rounded-full bg-(--s-soft) px-3 text-[13px] font-medium outline-offset-2 outline-(--s-ink) focus-visible:outline-2">
            {chip}
          </button>
        ))}
      </div>
      <SideComposer autoFocus={byReader && !narrow} draft={thread.draft} onDraft={onDraft} onAsk={onAsk} busy={busy} onStop={onStop} />
    </Frame>
  );
}

interface ComposerProps {
  draft: string;
  busy: boolean;
  autoFocus: boolean;
  onDraft: (text: string) => void;
  onAsk: (text: string) => void;
  onStop: () => void;
}

/** Enter sends, Shift+Enter adds a line. Send becomes Stop while a reply is running. */
export function SideComposer({ draft, busy, autoFocus, onDraft, onAsk, onStop }: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const ready = !busy && draft.trim().length > 0;
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const send = () => {
    if (!ready) return;
    onAsk(draft.trim());
    onDraft("");
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    send();
  };
  return (
    <div className="flex shrink-0 items-end gap-2 rounded-[24px] border border-(--s-line) py-1.5 pr-1.5 pl-4 focus-within:border-(--s-muted)">
      <textarea ref={ref} rows={1} value={draft} onChange={(e) => onDraft(e.target.value)} onKeyDown={onKey} aria-label="Ask about this part" placeholder="Ask about this part…" className="max-h-24 min-w-0 flex-1 resize-none bg-transparent py-1.5 leading-6 outline-none! in-data-sheet:text-base [field-sizing:content] placeholder:text-(--s-muted)" />
      <button
        type="button"
        onClick={() => {
          if (!busy) return send();
          onStop();
          ref.current?.focus();
        }}
        disabled={!busy && !ready}
        aria-label={busy ? "Stop" : "Send"} className="grid size-9 shrink-0 in-data-sheet:size-11 cursor-pointer place-items-center rounded-full bg-(--s-ink) text-(--s-card) outline-offset-2 outline-(--s-ink) focus-visible:outline-2 disabled:cursor-default disabled:opacity-25">
        {busy ? <Square size={13} fill="currentColor" aria-hidden /> : <ArrowUp size={16} aria-hidden />}
      </button>
    </div>
  );
}
