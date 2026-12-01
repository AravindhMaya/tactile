"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers or frames without the async clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export default function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
  variant = "ghost",
}: {
  text: string | (() => string);
  label?: string;
  copiedLabel?: string;
  className?: string;
  variant?: "ghost" | "outline" | "solid" | "icon";
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const styles = {
    ghost: "text-tactile-muted hover:bg-tactile-soft hover:text-tactile-ink",
    outline: "border border-tactile-line text-tactile-ink hover:bg-tactile-soft",
    solid: "bg-tactile-ink text-tactile-card hover:opacity-90",
    icon: "bg-tactile-card text-tactile-ink hover:bg-tactile-soft",
  }[variant];
  const isIcon = variant === "icon";

  return (
    <button
      type="button"
      data-copy-label={label}
      aria-label={isIcon ? (state === "copied" ? copiedLabel : label) : undefined}
      title={isIcon ? label : undefined}
      onClick={async () => {
        const ok = await writeClipboard(typeof text === "function" ? text() : text);
        setState(ok ? "copied" : "failed");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setState("idle"), 1600);
      }}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors ${
        isIcon ? "size-10" : "h-9 px-3"
      } ${styles} ${className}`}
    >
      {state === "copied" ? (
        <Check size={isIcon ? 18 : 15} aria-hidden="true" />
      ) : (
        <Copy size={isIcon ? 18 : 15} aria-hidden="true" />
      )}
      {isIcon ? (
        <span className="sr-only" aria-live="polite">
          {state === "copied" ? copiedLabel : ""}
        </span>
      ) : (
        <span aria-live="polite">{state === "copied" ? copiedLabel : state === "failed" ? "Copy failed" : label}</span>
      )}
    </button>
  );
}
