"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DigitalCounter from "@/components/DigitalCounter";
import {
  ModeTabs,
  Presets,
  Segmented,
  SettingsPanel,
  Transport,
  type Mode,
  type Settings,
} from "@/components/Controls";
import { TIMER_MAX, clamp, secondsOfDay } from "@/lib/time";

const DEFAULT_TIMER = 5 * 60;
/** How often the stopwatch and timer sample the clock, in ms. */
const INTERNAL_TICK = 10;

// ---- Web Audio -------------------------------------------------------------

type AudioCtor = typeof AudioContext;

function useAudio() {
  const ctx = useRef<AudioContext | null>(null);

  /** Create or wake the audio context. Call from a user gesture so browsers allow sound. */
  const unlock = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!ctx.current) {
      const Ctor: AudioCtor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return null;
      ctx.current = new Ctor();
    }
    if (ctx.current.state === "suspended") void ctx.current.resume();
    return ctx.current;
  }, []);

  const tone = useCallback(
    (frequency: number, seconds: number, peak: number, type: OscillatorType) => {
      const ac = unlock();
      if (!ac || peak <= 0) return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      gain.gain.setValueAtTime(peak, t + Math.max(0.01, seconds - 0.06));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    },
    [unlock],
  );

  /** 800 Hz, 0.4 s. */
  const beep = useCallback((volume: number) => tone(800, 0.4, 0.35 * volume, "sine"), [tone]);
  /** A short, quiet click for each change. */
  const tick = useCallback((volume: number) => tone(1900, 0.03, 0.06 * volume, "triangle"), [tone]);

  return useMemo(() => ({ unlock, beep, tick }), [unlock, beep, tick]);
}

// ---- Page -------------------------------------------------------------------

export default function Page() {
  const reducedMotion = useReducedMotion() ?? false;
  const audio = useAudio();

  const [mode, setMode] = useState<Mode>("clock");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [stroke, setStroke] = useState(false);
  const [settings, setSettings] = useState<Settings>({ bounce: 45, stagger: 45, sound: false, volume: 100 });
  const [flashKey, setFlashKey] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#17181a" : "#f4f4f4");
  }, [theme]);

  // Clock: local time, re-read on every second boundary.
  const [clockSeconds, setClockSeconds] = useState<number | null>(null);
  const [timeZone, setTimeZone] = useState("");
  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
    let id = 0;
    const update = () => {
      const now = new Date();
      setClockSeconds(secondsOfDay(now));
      id = window.setTimeout(update, 1000 - now.getMilliseconds() + 5);
    };
    update();
    return () => window.clearTimeout(id);
  }, []);

  // Stopwatch: counts up, sampled every 10 ms, shown in whole seconds.
  const stopwatch = useRef({ startedAt: 0, bankedMs: 0 });
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  useEffect(() => {
    if (!stopwatchRunning) return;
    const id = window.setInterval(() => {
      const ms = stopwatch.current.bankedMs + performance.now() - stopwatch.current.startedAt;
      setStopwatchSeconds(Math.floor(ms / 1000));
    }, INTERNAL_TICK);
    return () => window.clearInterval(id);
  }, [stopwatchRunning]);

  // Timer: counts down from the last set time.
  const timer = useRef({ endsAt: 0, remainingMs: DEFAULT_TIMER * 1000 });
  const timerSecondsRef = useRef(DEFAULT_TIMER);
  const [timerSetTo, setTimerSetTo] = useState(DEFAULT_TIMER);
  const [timerSeconds, setTimerSecondsState] = useState(DEFAULT_TIMER);
  const [timerRunning, setTimerRunning] = useState(false);
  const setTimerSeconds = (s: number) => {
    timerSecondsRef.current = s;
    setTimerSecondsState(s);
  };

  const latest = useRef({ settings, reducedMotion });
  latest.current = { settings, reducedMotion };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      const left = timer.current.endsAt - performance.now();
      if (left <= 0) {
        window.clearInterval(id);
        timer.current.remainingMs = 0;
        timerSecondsRef.current = 0;
        setTimerSecondsState(0);
        setTimerRunning(false);
        if (!latest.current.reducedMotion) {
          setFlashKey((k) => k + 1);
          audio.beep(latest.current.settings.volume / 100);
        }
        return;
      }
      const s = Math.ceil(left / 1000);
      timerSecondsRef.current = s;
      setTimerSecondsState(s);
    }, INTERNAL_TICK);
    return () => window.clearInterval(id);
  }, [timerRunning, audio]);

  const setTimerTo = (seconds: number) => {
    const s = clamp(seconds, 0, TIMER_MAX);
    setTimerRunning(false);
    timer.current.remainingMs = s * 1000;
    setTimerSetTo(s);
    setTimerSeconds(s);
  };

  /** Drag / arrow-key edits. Refuse anything that would leave 0..99:59:59. */
  const adjustTimer = useCallback(
    (weight: number, steps: number) => {
      if (mode !== "timer" || timerRunning) return false;
      const next = timerSecondsRef.current + weight * steps;
      if (next < 0 || next > TIMER_MAX) return false;
      timer.current.remainingMs = next * 1000;
      timerSecondsRef.current = next;
      setTimerSecondsState(next);
      setTimerSetTo(next);
      return true;
    },
    [mode, timerRunning],
  );

  // ---- Transport ----------------------------------------------------------

  const running = mode === "stopwatch" ? stopwatchRunning : mode === "timer" ? timerRunning : false;
  const canStart = mode === "stopwatch" || (mode === "timer" && (timerSeconds > 0 || timerSetTo > 0));

  const toggle = () => {
    audio.unlock();
    if (mode === "stopwatch") {
      if (stopwatchRunning) {
        stopwatch.current.bankedMs += performance.now() - stopwatch.current.startedAt;
        setStopwatchRunning(false);
      } else {
        stopwatch.current.startedAt = performance.now();
        setStopwatchRunning(true);
      }
    } else if (mode === "timer") {
      if (timerRunning) {
        timer.current.remainingMs = Math.max(0, timer.current.endsAt - performance.now());
        setTimerRunning(false);
      } else {
        if (timer.current.remainingMs <= 0) {
          if (timerSetTo <= 0) return;
          timer.current.remainingMs = timerSetTo * 1000;
          setTimerSeconds(timerSetTo);
        }
        timer.current.endsAt = performance.now() + timer.current.remainingMs;
        setTimerRunning(true);
      }
    }
  };

  const reset = () => {
    if (mode === "stopwatch") {
      setStopwatchRunning(false);
      stopwatch.current = { startedAt: 0, bankedMs: 0 };
      setStopwatchSeconds(0);
    } else if (mode === "timer") {
      setTimerTo(timerSetTo);
    }
  };

  // Space toggles Start/Pause, R resets — anywhere on the page.
  const keys = useRef({ toggle, reset, mode });
  keys.current = { toggle, reset, mode };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      if (keys.current.mode === "clock") return;
      if (e.code === "Space" || e.key === " ") {
        if (tag === "BUTTON") return; // let the focused button do its own thing
        e.preventDefault();
        keys.current.toggle();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        keys.current.reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---- Display ------------------------------------------------------------

  const value =
    mode === "clock" ? (clockSeconds ?? 0) : mode === "stopwatch" ? stopwatchSeconds : timerSeconds;

  // Optional tick sound on every change of the shown value.
  const lastShown = useRef(value);
  useEffect(() => {
    if (lastShown.current === value) return;
    lastShown.current = value;
    const { settings: s, reducedMotion: rm } = latest.current;
    if (s.sound && !rm) audio.tick(s.volume / 100);
  }, [value, audio]);

  const label = mode === "clock" ? "Local time" : mode === "stopwatch" ? "Stopwatch" : "Timer";

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-tick-ink">Tick</h1>
          <p className="text-sm text-tick-muted max-sm:hidden">A simple digital time counter.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Fill"
            value={theme}
            onChange={setTheme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
          <Segmented
            label="Stroke"
            value={stroke ? "on" : "off"}
            onChange={(v) => setStroke(v === "on")}
            options={[
              { value: "off", label: "Stroke off" },
              { value: "on", label: "Stroke on" },
            ]}
          />
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="flex w-full max-w-xl flex-col gap-4">
          <section
            aria-label="Counter"
            className={`flex flex-col items-center gap-5 rounded-[32px] border bg-tick-card px-4 py-6 sm:px-8 sm:py-8 ${
              stroke ? "border-tick-line" : "border-transparent"
            }`}
          >
            <ModeTabs mode={mode} onChange={setMode} />

            <DigitalCounter
              value={value}
              cyclic={mode === "clock"}
              bounce={settings.bounce}
              stagger={settings.stagger}
              reducedMotion={reducedMotion}
              editable={mode === "timer" && !timerRunning}
              onAdjust={adjustTimer}
              flashKey={flashKey}
              label={label}
            />

            {mode === "clock" ? (
              <p className="flex h-14 items-center text-sm text-tick-muted">
                Local time{timeZone ? ` · ${timeZone.replace(/_/g, " ")}` : ""}
              </p>
            ) : (
              <Transport running={running} canStart={canStart} onToggle={toggle} onReset={reset} />
            )}

            {mode === "timer" && <Presets active={timerSetTo} onPick={setTimerTo} />}
          </section>

          <section
            className={`rounded-[28px] border bg-tick-card px-5 py-5 sm:px-8 ${
              stroke ? "border-tick-line" : "border-transparent"
            }`}
          >
            <SettingsPanel settings={settings} onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))} />
          </section>

          <p id="tick-hint" className="text-center text-sm text-tick-muted">
            Drag a digit up / down to change it. ArrowUp / ArrowDown work too.
          </p>
        </div>
      </div>
    </main>
  );
}
