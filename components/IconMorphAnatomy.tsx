"use client";

// The Anatomy tab for Icon Morph: one small animated story, drawn with the block's real icons and engine.
import { useEffect, useRef, useState } from "react";
import { createMorph } from "@/blocks/icon-morph/engine";
import { done, search, terminal } from "@/blocks/icon-morph/icons";

const BEATS = [
  { line: "It starts with a grid.", seconds: 1.8 },
  { line: "One line holds it.", seconds: 1.8 },
  { line: "One acts.", seconds: 1.6 },
  { line: "One names it.", seconds: 1.6 },
  { line: "Then it comes alive.", seconds: 2.8 },
  { line: "And no line is left behind.", seconds: 4.4 },
];
const FAINT = 0.18;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v));

export default function IconMorphAnatomy() {
  const [beat, setBeat] = useState(0);
  const [held, setHeld] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const view = useRef({ beat, held });
  const [morph] = useState(() => createMorph(terminal, { loop: false }));

  useEffect(() => {
    view.current = { beat, held };
  }, [beat, held]);

  useEffect(() => {
    const el = svg.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const grid = el.querySelector("g")!;
    const paths = Array.from(el.querySelectorAll("path[data-stroke]"));
    let raf = 0, last = 0, shown = -1, time = 0, gridOpacity = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const { beat, held } = view.current;
      if (beat !== shown) {
        shown = beat;
        time = 0;
        // Beats can be visited in any order, so set the starting icon each time.
        morph.configure({ loop: beat >= 4 && !still.matches });
        if (beat < 5) morph.snap(terminal);
      }
      time += dt;
      // The last beat travels: terminal, then search, then done.
      if (beat === 5) {
        const next = still.matches || time > 2.2 ? done : search;
        if (still.matches) morph.snap(next);
        else morph.to(next);
      }
      if (!still.matches) morph.tick(dt);

      gridOpacity += ((beat < 4 ? 0.5 : 0) - gridOpacity) * (still.matches ? 1 : Math.min(1, dt * 4));
      grid.setAttribute("opacity", gridOpacity.toFixed(3));

      morph.frame().forEach((s, i) => {
        let opacity = s.opacity, drawn = 1;
        if (beat < 4) {
          // Stroke i arrives on beat i + 1 and steps back when the next one speaks.
          const arriving = beat === i + 1;
          drawn = arriving && !still.matches ? ease(time / 1.1) : beat > i ? 1 : 0;
          opacity = arriving ? 1 : FAINT * 2;
        } else if (beat === 5) opacity = i === 1 ? 1 : FAINT;
        const path = paths[i]!;
        path.setAttribute("d", s.d);
        path.setAttribute("opacity", drawn > 0.01 ? opacity.toFixed(2) : "0");
        path.setAttribute("stroke-dasharray", drawn < 1 ? `${drawn} 2` : "none");
      });

      if (!held && !still.matches && time > BEATS[beat]!.seconds) setBeat((beat + 1) % BEATS.length);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [morph]);

  return (
    <section aria-label="Icon Morph anatomy" className="mt-5 grid min-h-[560px] place-items-center rounded-[28px] bg-tactile-bg px-4 py-12 text-tactile-ink">
      <div className="flex flex-col items-center">
        <svg ref={svg} viewBox="0 0 24 24" width={112} height={112} fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g strokeWidth={0.05} opacity={0}>
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 3} 0V24M0 ${i * 3}H24`} />)}
            <circle cx={12} cy={12} r={10.5} />
          </g>
          {[0, 1, 2].map((i) => <path key={i} data-stroke pathLength={1} />)}
        </svg>
        <p aria-live={held ? "polite" : "off"} className="mt-10 h-6 text-[15px] text-tactile-muted">{BEATS[beat]!.line}</p>
        <div role="group" aria-label="Story" className="mt-8 flex">
          {BEATS.map((b, i) => (
            <button
              key={b.line}
              type="button"
              aria-label={b.line}
              aria-pressed={i === beat && held}
              // A dot jumps to its beat and holds there; pressing it again plays on.
              onClick={() => {
                setHeld(!(held && i === beat));
                setBeat(i);
              }}
              className="grid size-6 cursor-pointer place-items-center rounded-full outline-tactile-ink focus-visible:outline-2"
            >
              <span className={`h-1.5 rounded-full transition-all ${i === beat ? `w-4 ${held ? "bg-tactile-muted" : "bg-tactile-ink"}` : "w-1.5 bg-tactile-line"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
