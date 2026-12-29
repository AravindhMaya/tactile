"use client";

import { ChevronDown } from "lucide-react";
import { Segmented } from "@/components/Controls";
import { isShown, onStage, shownPresets, tunableProps, type Block, type Values } from "@/lib/blocks";

/**
 * Builds a block's controls from its registry entry: every "switch" prop under
 * SWITCHES, every "level" prop under LEVELS. Reuses Tick's segmented control
 * and range styling, so the panel looks like Tick's own settings.
 */
export default function ControlsPanel({
  block,
  values,
  onChange,
  group,
}: {
  block: Block;
  values: Values;
  onChange: (patch: Values) => void;
  /** Show only the controls of this group; ungrouped ones when unset. */
  group?: "effects";
}) {
  const all = tunableProps(block).filter(
    (p) => !onStage(p) && p.control.group === group && isShown(p, values),
  );
  const isLead = (p: (typeof all)[number]) => p.control.kind === "switch" && p.control.lead === true;
  const lead = all.filter(isLead);
  const props = all.filter((p) => !isLead(p));
  const presets = shownPresets(block, values);
  const sections = [...new Set(props.flatMap((p) => p.control.section ?? []))];
  const activePreset = presets.find((preset) =>
    Object.entries(preset.values).every(([k, v]) => (Array.isArray(v) ? v.includes(values[k] as never) : values[k] === v)),
  );
  function fields(list: typeof props, headings: boolean) {
    const switches = list.filter((p) => p.control.kind === "switch");
    const levels = list.filter((p) => p.control.kind === "level");
    const colors = list.filter((p) => p.control.kind === "color");
    return (
      <>
      {switches.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className={headings ? "mb-3 text-sm font-semibold text-tactile-ink" : "sr-only"}>Switches</legend>
          {switches.map((prop) => {
            if (prop.control.kind !== "switch") return null;
            const options = prop.control.options.map((o) => ({ value: String(o.value), label: o.label }));
            // Long option lists go under their label, so they never widen the panel.
            const stacked = options.length >= 3 && options.reduce((n, o) => n + String(o.label).length, 0) > 14;
            return (
              <div key={prop.name} className={stacked ? "flex flex-col items-start gap-2" : "flex items-center justify-between gap-3"}>
                <span className="text-sm font-medium text-tactile-ink">{prop.control.label}</span>
                {options.length > 3 && stacked ? (
                  <select
                    aria-label={prop.control.label}
                    value={String(values[prop.name] ?? prop.default)}
                    onChange={(e) => onChange({ [prop.name]: e.target.value })}
                    className="h-9 w-full rounded-full border border-tactile-line bg-tactile-page px-3 text-sm text-tactile-ink"
                  >
                    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                <Segmented
                  label={prop.control.label}
                  value={String(values[prop.name] ?? prop.default)}
                  options={options}
                  onChange={(raw) => {
                    if (prop.control.kind !== "switch") return;
                    const match = prop.control.options.find((o) => String(o.value) === raw);
                    if (match) onChange({ ...match.set, [prop.name]: match.value });
                  }}
                />
                )}
              </div>
            );
          })}
        </fieldset>
      )}

      {colors.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 text-sm font-semibold text-tactile-ink">Gradient colours</legend>
          <div className="flex gap-2">
            {colors.map((prop) => (
              <input
                key={prop.name}
                type="color"
                aria-label={prop.control.label}
                value={String(values[prop.name] ?? prop.default)}
                onChange={(e) => onChange({ [prop.name]: e.target.value })}
                className="h-9 flex-1 cursor-pointer rounded-lg border border-tactile-line bg-transparent p-1"
              />
            ))}
          </div>
        </fieldset>
      )}

      {levels.length > 0 && (
        <fieldset className="flex flex-col gap-4">
          <legend className={headings ? "mb-3 text-sm font-semibold text-tactile-ink" : "sr-only"}>Levels</legend>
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
                  step={c.step}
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
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {lead.length > 0 && fields(lead, false)}
      {!group && !block.stageFeel && presets.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-tactile-ink">Feel</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {presets.map((preset) => {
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
      {sections.length > 0 ? (
        <div className="flex flex-col border-y border-tactile-line">
          {sections.map((section, i) => (
            // A shared name makes the browser keep one section open at a time.
            <details key={section} name={`${block.slug}-controls`} open={i === 0} className="group border-tactile-line not-first:border-t">
              <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-tactile-ink [&::-webkit-details-marker]:hidden">
                {section}
                <ChevronDown size={16} aria-hidden="true" className="text-tactile-muted transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-5 pt-1 pb-4">{fields(props.filter((p) => p.control.section === section), false)}</div>
            </details>
          ))}
        </div>
      ) : (
        fields(props, true)
      )}
    </div>
  );
}
