"use client";

/**
 * A switch that sits under a block's preview, like the one inside AI running status:
 * a soft track with a raised active pill, 32px buttons and 13px text.
 */
export default function StageSwitch({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  /** The active option. An empty string leaves every option off, e.g. a hand-tuned Feel. */
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap justify-center gap-0.5 rounded-[18px] bg-tactile-soft p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-8 cursor-pointer rounded-full px-3.5 max-[420px]:px-2 text-[13px] font-medium outline-offset-2 outline-tactile-ink transition-colors focus-visible:outline-2 ${
            o.value === value ? "bg-tactile-card text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
