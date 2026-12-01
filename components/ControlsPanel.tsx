"use client";

import { Segmented } from "@/components/Controls";
import { tunableProps, type Block, type PropValue, type Values } from "@/lib/blocks";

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
  onChange: (name: string, value: PropValue) => void;
}) {
  const props = tunableProps(block);
  const switches = props.filter((p) => p.control.kind === "switch");
  const levels = props.filter((p) => p.control.kind === "level");

  return (
    <div className="flex flex-col gap-6">
      {switches.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs font-semibold tracking-wide text-tactile-muted">Switches</legend>
          {switches.map((prop) => {
            if (prop.control.kind !== "switch") return null;
            const options = prop.control.options.map((o) => ({ value: String(o.value), label: o.label }));
            return (
              <div key={prop.name} className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-tactile-ink">{prop.control.label}</span>
                <Segmented
                  label={prop.control.label}
                  value={String(values[prop.name] ?? prop.default)}
                  options={options}
                  onChange={(raw) => {
                    if (prop.control.kind !== "switch") return;
                    const match = prop.control.options.find((o) => String(o.value) === raw);
                    if (match) onChange(prop.name, match.value);
                  }}
                />
              </div>
            );
          })}
        </fieldset>
      )}

      {levels.length > 0 && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-xs font-semibold tracking-wide text-tactile-muted">Levels</legend>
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
                  onChange={(e) => onChange(prop.name, Number(e.target.value))}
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
