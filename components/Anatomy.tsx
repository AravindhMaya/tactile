"use client";

// The Anatomy tab for Agent Glyph: take the three strokes apart. Reads the block's real icons and engine.
import { useEffect, useRef, useState } from "react";
import { ICONS, STATES, createGlyph, plan, type GlyphState, type IconName, type Stroke } from "@/blocks/agent-glyph/glyph";
import { Segmented } from "@/components/Controls";

const PARTS = [
  { value: "all", label: "All", note: "Three strokes, always" },
  { value: "0", label: "Body", note: "Body: the main shape" },
  { value: "1", label: "Actor", note: "Actor: the main accent, often the moving part" },
  { value: "2", label: "Detail", note: "Detail: the support mark" },
] as const;
type Part = (typeof PARTS)[number]["value"];

const RULES = [
  "Exactly three strokes: body, actor, detail. An unused one shrinks to a dot.",
  "64 points per stroke, on one grid centred on 0,0.",
  "Closed shapes start at the top and run clockwise; open lines run left to right, top to bottom.",
  "Each icon is a loop: a period and a pose(t) that returns the three strokes.",
];

const GROUPS = Object.entries(STATES) as [GlyphState, (typeof STATES)[GlyphState]][];
const stateOf = (name: IconName) => GROUPS.find(([, s]) => s.icons.includes(name))![0];
const toPath = (p: [number, number][]) => "M" + p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L");
const svg = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Where each point travels: the engine's own point order, drawn as a straight path (the live motion uses springs). */
function between(a: IconName, b: IconName, k: number): Stroke[] {
  const from = ICONS[a].pose(0), to = ICONS[b].pose(0);
  const order = plan([from[0].p, from[1].p, from[2].p], to);
  return to.map((t, s) => ({
    o: from[s]!.o + (t.o - from[s]!.o) * k,
    p: t.p.map((q, j): [number, number] => {
      const f = from[s]!.p[order[s]![j]!]!;
      return [f[0] + (q[0] - f[0]) * k, f[1] + (q[1] - f[1]) * k];
    }),
  }));
}

export default function Anatomy() {
  const [name, setName] = useState<IconName>("magnifier");
  const [to, setTo] = useState<IconName>("pencil");
  const [part, setPart] = useState<Part>("all");
  const [points, setPoints] = useState(false);
  const [k, setK] = useState(0);
  const big = useRef<SVGSVGElement>(null);
  const [engine] = useState(() => createGlyph(stateOf("magnifier"), "magnifier"));
  const view = useRef({ name, to, part, points, k });
  view.current = { name, to, part, points, k };

  useEffect(() => {
    const el = big.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const paths = Array.from(el.querySelectorAll("path"));
    let raf = 0, last = 0;
    const draw = (now: number) => {
      const v = view.current;
      if (still.matches) engine.snap(stateOf(v.name), v.name);
      else {
        engine.request(stateOf(v.name), v.name);
        engine.tick(last ? (now - last) / 1000 : 0);
      }
      last = now;
      const frame = v.k ? between(v.name, v.to, v.k).map((s) => ({ d: toPath(s.p), o: s.o })) : engine.frame();
      frame.forEach((s, i) => {
        const o = v.part === "all" ? s.o : Number(v.part) === i ? 1 : s.o && 0.1;
        paths[i]!.setAttribute("d", s.d);
        paths[i]!.setAttribute("opacity", String(o));
        // The dots are a zero-length dash at every point of the same path.
        const dots = paths[i + 3]!;
        const on = v.points && (v.part === "all" || Number(v.part) === i) && s.o > 0.05;
        dots.setAttribute("d", on ? s.d.slice(1).split("L").map((q) => `M${q}h0`).join("") : "");
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  const pick = (next: IconName) => {
    setName(next);
    // Never morph an icon into itself.
    if (next === to) setTo(name);
    setK(0);
  };

  return (
    <section aria-label="Agent Glyph anatomy" className="mt-5 flex flex-col gap-5">
      <div className="flex flex-col items-center rounded-[28px] bg-tactile-bg px-4 py-8">
        <div className="rounded-3xl border border-tactile-line bg-tactile-card p-4 text-tactile-ink">
          <svg ref={big} viewBox="-32 -32 64 64" className="size-60" strokeWidth={3.2} {...svg}>
            {[0, 1, 2].map((i) => <path key={i} />)}
            {[0, 1, 2].map((i) => <path key={i + 3} stroke="#3aa0f0" strokeWidth={0.7} />)}
          </svg>
        </div>
        <p role="status" className="mt-3 text-center text-[13px] text-tactile-muted">
          {name}{k ? ` → ${to}` : ""} · {PARTS.find((p) => p.value === part)!.note}
        </p>

        <div className="mt-14 flex flex-col items-center gap-2">
          <Segmented label="Stroke" value={part} onChange={setPart} options={PARTS.map(({ value, label }) => ({ value, label }))} />
          <Segmented
            label="Points"
            value={points ? "on" : "off"}
            onChange={(v) => setPoints(v === "on")}
            options={[{ value: "off", label: "Lines" }, { value: "on", label: "Points" }]}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-[13px] text-tactile-ink">
          <label className="flex items-center gap-2">
            Morph to
            <select value={to} onChange={(e) => setTo(e.target.value as IconName)} className="h-8 rounded-full border border-tactile-line bg-tactile-card px-3">
              {Object.keys(ICONS).filter((n) => n !== name).map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <input
            type="range" min={0} max={1} step={0.01} value={k} aria-label="Path position"
            onChange={(e) => setK(Number(e.target.value))}
            className="tick-range w-48!" style={{ "--fill": `${k * 100}%` } as React.CSSProperties}
          />
          <span className="w-10 tabular-nums">{Math.round(k * 100)}%</span>
        </div>
        <p className="mt-1 text-center text-xs text-tactile-muted">Path view. The live block moves with springs.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {GROUPS.map(([id, state]) => (
          <div key={id} className="rounded-3xl border border-tactile-line p-4">
            <h2 className="text-sm font-medium text-tactile-ink">{state.label}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.icons.map((n) => (
                <button
                  key={n} type="button" aria-pressed={n === name} onClick={() => pick(n)}
                  className={`flex w-[72px] cursor-pointer flex-col items-center gap-1 rounded-2xl border py-2 text-xs text-tactile-ink ${n === name ? "border-tactile-ink" : "border-tactile-line"}`}
                >
                  <svg viewBox="-28 -28 56 56" width={28} height={28} strokeWidth={4} {...svg}>
                    {ICONS[n].pose(0).map((s, i) => <path key={i} d={toPath(s.p)} opacity={s.o} />)}
                  </svg>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-base font-semibold text-tactile-ink">Draw your own</h2>
        <ul className="mt-2 list-disc pl-5 text-[15px] leading-relaxed text-tactile-ink">
          {RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </div>
    </section>
  );
}
