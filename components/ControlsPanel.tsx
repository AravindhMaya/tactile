"use client";

import { Segmented } from "@/components/Controls";
import { tunableProps, type Block, type Values } from "@/lib/blocks";

/**
 * Builds a block's controls from its registry entry: every "switch" prop under
 * SWITCHES, every "level" prop under LEVELS. Reuses Tick's segmented control
 * and range styling, so the panel looks like Tick's own settings.
 */
export default function ControlsPanel({
  block,
  values,
  onChange,
}: {
  block: Block;
  values: Values;
  onChange: (patch: Values) => void;
}) {
  const props = tunableProps(block);
  const activePreset = block.presets.find((preset) =>
    Object.entries(preset.values).every(([k, v]) => values[k] === v),
  );
  const switches = props.filter((p) => p.control.kind === "switch");
  const levels = props.filter((p) => p.control.kind === "level");

  return (
    <div className="flex flex-col gap-6">
      {block.presets.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-tactile-ink">Feel</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {block.presets.map((preset) => {
              const active = preset === activePreset;
              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(preset.values)}
                  className={`h-9 rounded-full border text-sm font-medium transition-colors ${
                    active
                      ? "border-tactile-ink bg-tactile-ink text-tactile-page"
                      : "border-tactile-line text-tactile-ink hover:bg-tactile-soft"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-tactile-muted" aria-live="polite">
            {activePreset ? activePreset.note : "Custom: tuned by hand."}
          </p>
        </fieldset>
      )}
      {switches.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold text-tactile-ink">Switches</legend>
          {switches.map((prop) => {
            if (prop.control.kind !== "switch") return null;
            const options = prop.control.options.map((o) => ({ value: String(o.value), label: o.label }));
            return (
              <div
                key={prop.name}
                className={`flex gap-3 ${options.length > 3 ? "flex-col items-stretch" : "items-center justify-between"}`}
              >
                <span className="text-sm font-medium text-tactile-ink">{prop.control.label}</span>
                <div className={options.length > 3 ? "[&>div]:flex [&>div]:w-full [&_button]:flex-1 [&_button]:justify-center [&_button]:px-1" : undefined}>
                <Segmented
                  label={prop.control.label}
                  value={String(values[prop.name] ?? prop.default)}
                  options={options}
                  onChange={(raw) => {
                    if (prop.control.kind !== "switch") return;
                    const match = prop.control.options.find((o) => String(o.value) === raw);
                    if (match) onChange({ [prop.name]: match.value });
                  }}
                />
                </div>
              </div>
            );
          })}
        </fieldset>
      )}

      {levels.length > 0 && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold text-tactile-ink">Levels</legend>
          {levels.map((prop) => {
            const c = prop.control;
            if (c.kind !== "level") return null;
            const value = Number(values[prop.name] ?? prop.default);
            const id = `level-${prop.name}`;
            const fill = ((value - c.min) / (c.max - c.min)) * 100;
            return (
              <div key={prop.name} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between">
                  <label htmlFor={id} className="text-sm font-medium text-tactile-ink">
                    {c.label}
                  </label>
                  <output htmlFor={id} className="text-sm tabular-nums text-tactile-muted">
                    {value}
                    {c.unit}
                  </output>
                </div>
                <input
                  id={id}
                  type="range"
                  className="tick-range"
                  min={c.min}
                  max={c.max}
                  value={value}
                  aria-describedby={`${id}-hint`}
                  style={{ ["--fill" as string]: `${fill}%` }}
                  onChange={(e) => onChange({ [prop.name]: Number(e.target.value) })}
                />
                <p id={`${id}-hint`} className="text-xs text-tactile-muted">
                  {prop.description}
                </p>
              </div>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
