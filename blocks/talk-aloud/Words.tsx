"use client";

import { useEffect, useLayoutEffect, useReducer, useRef, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { spot, wordProgress, type Word } from "./logic";
import type { Highlight } from "./theme";

interface Props {
  words: ReadonlyArray<Word>;
  /** The word being said, or -1. */
  current: number;
  /** Show words up to this index. Live replies grow as they are said. */
  shown: number;
  /** Speaking or paused: the highlight shows. */
  active: boolean;
  paused: boolean;
  highlight: Highlight;
  /** The reply was cut off after `shown`: draw a caret there, and the rest faintly when `showUnsaid`. */
  cut?: boolean;
  showUnsaid?: boolean;
  /** Fade new words in as they arrive (live replies). */
  arrive?: boolean;
  startedAt: RefObject<number>;
  rate: number;
  reduced: boolean;
  /** A word was clicked. Pointer only; keyboard users move by sentence. */
  onPick?: (index: number) => void;
}

const GLIDE = "transform 180ms cubic-bezier(.3,.7,.2,1), width 180ms cubic-bezier(.3,.7,.2,1), opacity 200ms";
const OVERLAY: Record<Exclude<Highlight, "spotlight">, CSSProperties> = {
  glide: { borderRadius: 8, background: "var(--ta-wash)" },
  marker: { borderRadius: 5, background: "color-mix(in srgb, var(--ta-hl) 20%, transparent)" },
  aurora: { borderRadius: 6, background: "linear-gradient(90deg, transparent, color-mix(in srgb, var(--ta-hl2) 18%, transparent) 30%, color-mix(in srgb, var(--ta-hl) 24%, transparent))" },
  tracer: { borderRadius: 2, background: "var(--ta-hl)", boxShadow: "0 0 10px 0 color-mix(in srgb, var(--ta-hl) 55%, transparent)" },
};
const OPACITY = { now: 1, said: 1, ahead: 0.62, away: 0.32 } as const;

/** The reply, word by word, with the chosen highlight following the voice. */
export default function Words({ words, current, shown, active, paused, highlight, cut = false, showUnsaid = false, arrive = false, startedAt, rate, reduced, onPick }: Props) {
  const root = useRef<HTMLParagraphElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const lastTop = useRef<number | null>(null);
  const seen = useRef(shown);
  // Text reflows on resize or rotation: place the highlight again.
  const [layout, relayout] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => relayout());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Places the highlight. Glide hops word to word; the others track the voice through the word, every frame.
  useLayoutEffect(() => {
    const box = mark.current;
    if (!box) return;
    const hide = () => {
      box.style.opacity = "0";
      lastTop.current = null;
    };
    if (!active || highlight === "spotlight") return hide();
    let raf = 0;
    const draw = () => {
      const el = root.current?.querySelector<HTMLElement>(`[data-i="${current}"]`);
      if (!el) return hide();
      const top = el.offsetTop;
      const p = paused || reduced ? 1 : wordProgress(startedAt.current, performance.now(), words[current]?.text, rate);
      let x = el.offsetLeft - 4;
      let y = top;
      let w = el.offsetWidth + 8;
      let h = el.offsetHeight;
      if (highlight === "tracer") {
        x = el.offsetLeft - 2;
        y = top + h - 3;
        w = Math.max(6, el.offsetWidth * p + 4);
        h = 2;
      } else if (highlight !== "glide") {
        // Marker and Aurora sweep from the start of the line to where the voice is.
        let first = el;
        for (let k = current - 1; k >= 0; k--) {
          const prev = root.current?.querySelector<HTMLElement>(`[data-i="${k}"]`);
          if (!prev || prev.offsetTop !== top) break;
          first = prev;
        }
        x = first.offsetLeft - 3;
        y = top + 2;
        w = el.offsetLeft + el.offsetWidth * p - first.offsetLeft + 6;
        h = el.offsetHeight - 4;
      }
      // A new line: jump there instead of sliding across the paragraph.
      const jump = highlight !== "glide" || reduced || lastTop.current !== top;
      box.style.transition = jump ? "opacity 200ms" : GLIDE;
      lastTop.current = top;
      box.style.transform = `translate(${x}px, ${y}px)`;
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;
      box.style.opacity = paused ? "0.5" : "1";
      if (highlight !== "glide" && !paused && !reduced) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [active, current, highlight, paused, rate, reduced, startedAt, words, layout]);

  // New words in a live reply fade in softly.
  useEffect(() => {
    const from = seen.current;
    seen.current = shown;
    if (!arrive || reduced || shown <= from) return;
    for (let k = Math.max(0, from + 1); k <= shown; k++) {
      root.current?.querySelector<HTMLElement>(`[data-i="${k}"]`)?.animate?.([{ opacity: 0, filter: "blur(3px)" }, { opacity: 1, filter: "blur(0)" }], { duration: 220, easing: "ease-out" });
    }
  }, [arrive, reduced, shown]);

  const pick = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
    const i = Number(el?.dataset.i);
    if (el && Number.isInteger(i) && i <= shown && onPick) onPick(i);
  };

  const last = cut && showUnsaid ? words.length - 1 : shown;
  return (
    <p ref={root} onClick={pick} className="relative m-0 leading-[1.65] text-(--ta-ink) [overflow-wrap:anywhere]">
      <span ref={mark} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 opacity-0" style={highlight === "spotlight" ? undefined : OVERLAY[highlight]} />
      {words.slice(0, last + 1).map((w, i) => {
        const unsaid = i > shown;
        const s = active ? spot(words, i, current) : "said";
        const style: CSSProperties = { transition: reduced ? undefined : "color 250ms, opacity 400ms" };
        if (unsaid) Object.assign(style, { color: "var(--ta-muted)", opacity: 0.55 });
        else if (active && i > current && highlight !== "spotlight") style.color = "var(--ta-muted)";
        if (!unsaid && active && highlight === "spotlight") style.opacity = OPACITY[s];
        if (!unsaid && s === "now" && (highlight === "glide" || highlight === "spotlight")) style.color = "var(--ta-word)";
        return (
          <span key={i}>
            {cut && i === shown + 1 && <span aria-hidden="true" className="mx-1 inline-block h-[1.1em] w-0.5 rounded-sm bg-(--ta-ink) align-[-0.15em]" />}
            <span data-i={i} className={`relative ${onPick && !unsaid ? "cursor-pointer" : ""}`} style={style}>{w.text}</span>{" "}
          </span>
        );
      })}
    </p>
  );
}
