"use client";

import { useEffect, useRef } from "react";
import { paint, type Colors, type Look, type OrbForm } from "./draw";

import { MOODS, STILL, breath, follow, simulatedLevel, targetEnergy, type OrbState } from "./engine";

export interface OrbProps {
  /** What the assistant is doing. */
  state?: OrbState;
  /** Voice level, 0 to 1. A number, or a ref you update every frame (see useMicLevel). Left out, the orb plays a stand-in voice. */
  level?: number | { current: number };
  form?: OrbForm;
  /** Width and height in px. Shrinks to fit a narrow parent. */
  size?: number;
  /** Three colours, swept around the orb. */
  colors?: Colors;
  /** Ring weight, 0 to 1 of the size. */
  thickness?: number;
  /** How hard the level moves the shape. 1 is the designed amount. */
  reactivity?: number;
  /** Time multiplier for everything. */
  speed?: number;
  /** Soft light around the shape, 0 to 1. */
  glow?: number;
  /** Wide ambient light behind it. */
  halo?: boolean;
  /** Tunes the halo and shading for a dark surface. */
  dark?: boolean;
  /** Accessible name. Defaults to the state. */
  label?: string;
  className?: string;
}

export const COLORS: Colors = ["#7c5cff", "#4cc2ff", "#ff4fd0"];

const read = (level: OrbProps["level"], state: OrbState, t: number) =>
  typeof level === "number" ? level : level ? level.current : simulatedLevel(state, t);

export default function Orb(props: OrbProps) {
  const { state = "idle", size = 260, label, className = "" } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const redraw = useRef<() => void>(() => {});
  const still = useRef(false);

  useEffect(() => {
    latest.current = props;
    // With motion off nothing runs on its own, so a changed prop draws the still frame.
    if (still.current) redraw.current();
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sim = { t: 0, energy: 0, spin: 0, rate: 0, px: 0 };
    let raf = 0;
    let last = 0;
    let visible = true;

    const draw = () => {
      const p = latest.current;
      const s = p.state ?? "idle";
      const look: Look = {
        form: p.form ?? "dots",
        colors: p.colors ?? COLORS,
        thickness: p.thickness ?? 0.09,
        glow: p.glow ?? 0.5,
        halo: p.halo ?? true,
        dark: p.dark ?? false,
      };
      if (sim.px > 0) paint(ctx, sim.px, look, { energy: sim.energy, phase: sim.t * MOODS[s].drift, spin: sim.spin, breath: breath(sim.t), t: sim.t });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = latest.current;
      const s = p.state ?? "idle";
      const speed = p.speed ?? 1;
      sim.t += dt * speed;
      sim.energy = follow(sim.energy, targetEnergy(s, read(p.level, s, sim.t), sim.t, p.reactivity ?? 1), dt);
      sim.rate = follow(sim.rate, MOODS[s].spin, dt, 3, 3);
      sim.spin += dt * speed * sim.rate * Math.PI * 2;
      draw();
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    const run = () => {
      cancelAnimationFrame(raf);
      still.current = reduce.matches;
      if (reduce.matches) {
        sim.energy = STILL[latest.current.state ?? "idle"];
        draw();
      } else if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sim.px = el.clientWidth;
      el.width = el.height = Math.max(1, Math.round(sim.px * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    redraw.current = () => {
      sim.energy = STILL[latest.current.state ?? "idle"];
      draw();
    };
    const sizer = new ResizeObserver(resize);
    sizer.observe(el);
    // Off screen, the loop stops.
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !raf && !reduce.matches) run();
    });
    watcher.observe(el);
    reduce.addEventListener("change", run);
    resize();
    run();
    return () => {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      watcher.disconnect();
      reduce.removeEventListener("change", run);
    };
  }, []);

  return <canvas ref={canvas} role="img" aria-label={label ?? `Assistant ${state}`} className={className} style={{ width: size, maxWidth: "100%", aspectRatio: "1" }} />;
}
