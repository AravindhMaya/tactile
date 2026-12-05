"use client";

import { AlarmClock, Clock, Pause, Play, RotateCcw, Timer } from "lucide-react";
import type { ReactNode } from "react";

export type Mode = "clock" | "stopwatch" | "timer";

const MODES: { id: Mode; label: string; icon: ReactNode }[] = [
  { id: "clock", label: "Clock", icon: <Clock size={18} strokeWidth={2} aria-hidden="true" /> },
  { id: "stopwatch", label: "Stopwatch", icon: <Timer size={18} strokeWidth={2} aria-hidden="true" /> },
  { id: "timer", label: "Timer", icon: <AlarmClock size={18} strokeWidth={2} aria-hidden="true" /> },
];

/** Generic segmented control: a row of mutually exclusive buttons. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "sm",
  touch = false,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  size?: "sm" | "lg";
  /** Taller on phones, for main navigation such as page tabs. */
  touch?: boolean;
}) {
  const height = size === "lg" ? "h-14" : touch ? "h-9 max-sm:h-[52px]" : "h-9";
  const pad = size === "lg" ? "px-4 sm:px-5" : "px-3 max-[380px]:px-2.5";
  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex ${height} items-center gap-1 rounded-full bg-tick-soft p-1`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-full items-center gap-2 whitespace-nowrap rounded-full ${pad} text-sm font-medium transition-colors ${
              active ? "bg-tick-card text-tick-ink shadow-sm" : "text-tick-muted hover:text-tick-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function ModeTabs({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <Segmented
      label="Mode"
      size="lg"
      value={mode}
      onChange={onChange}
      options={MODES.map((m) => ({
        value: m.id,
        label: (
          <>
            {m.icon}
            <span className="max-[380px]:sr-only">{m.label}</span>
          </>
        ),
      }))}
    />
  );
}

export function Transport({
  running,
  canStart,
  onToggle,
  onReset,
}: {
  running: boolean;
  canStart: boolean;
  onToggle: () => void;
  onReset: () => void;
}) {
  return (
    <div className="@container w-full">
      <div className="flex items-center justify-center gap-3 @max-[270px]:gap-2">
        <button
          type="button"
          onClick={onToggle}
          disabled={!running && !canStart}
          aria-keyshortcuts="Space"
          className="inline-flex h-14 min-w-36 items-center justify-center gap-2 rounded-full bg-tick-ink px-7 @max-[270px]:min-w-0 @max-[270px]:px-3.5 text-base font-medium text-tick-card transition-opacity hover:opacity-90 disabled:opacity-35"
        >
          {running ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
          {running ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-keyshortcuts="R"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-tick-soft px-6 @max-[270px]:px-3.5 text-base font-medium text-tick-ink transition-colors hover:bg-tick-line"
        >
          <RotateCcw size={18} aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}

export const PRESETS = [1, 5, 10, 25] as const;

export function Presets({ active, onPick }: { active: number; onPick: (seconds: number) => void }) {
  return (
    <div role="group" aria-label="Timer presets" className="flex flex-wrap items-center justify-center gap-2">
      {PRESETS.map((minutes) => {
        const seconds = minutes * 60;
        const isActive = active === seconds;
        return (
          <button
            key={minutes}
            type="button"
            aria-pressed={isActive}
            onClick={() => onPick(seconds)}
            className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
              isActive
                ? "border-tick-ink bg-tick-ink text-tick-card"
                : "border-tick-line text-tick-ink hover:bg-tick-soft"
            }`}
          >
            {minutes} min
          </button>
        );
      })}
    </div>
  );
}

function Slider({
  id,
  label,
  hint,
  value,
  min,
  max,
  unit,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-tick-ink">
          {label}
        </label>
        <output htmlFor={id} className="text-sm tabular-nums text-tick-muted">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="tick-range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        style={{ ["--fill" as string]: `${fill}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <p id={`${id}-hint`} className="text-xs text-tick-muted">
        {hint}
      </p>
    </div>
  );
}

export interface Settings {
  bounce: number;
  stagger: number;
  sound: boolean;
  volume: number;
}

export function SettingsPanel({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}) {
  return (
    <section aria-label="Motion and sound" className="grid gap-5 sm:grid-cols-2">
      <Slider
        id="bounce"
        label="Bounce"
        hint="How lively a digit lands."
        value={settings.bounce}
        min={0}
        max={100}
        onChange={(bounce) => onChange({ bounce })}
      />
      <Slider
        id="stagger"
        label="Stagger"
        hint="Wait between one column and the next."
        value={settings.stagger}
        min={0}
        max={120}
        unit="ms"
        onChange={(stagger) => onChange({ stagger })}
      />
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-tick-ink" id="sound-label">
          Sound
        </span>
        <div aria-labelledby="sound-label">
          <Segmented
            label="Sound"
            value={settings.sound ? "on" : "off"}
            onChange={(v) => onChange({ sound: v === "on" })}
            options={[
              { value: "off", label: "Off" },
              { value: "on", label: "On" },
            ]}
          />
        </div>
        <p className="text-xs text-tick-muted">A soft tick on every change.</p>
      </div>
      <Slider
        id="volume"
        label="Volume"
        hint="Ticks, and the beep when the timer ends."
        value={settings.volume}
        min={0}
        max={100}
        unit="%"
        onChange={(volume) => onChange({ volume })}
      />
    </section>
  );
}
