"use client";

import { Moon, Sun } from "lucide-react";
import { setSiteTheme, useSiteTheme } from "@/lib/theme";

export default function ThemeToggle() {
  const theme = useSiteTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setSiteTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className="grid size-10 shrink-0 place-items-center rounded-full text-tactile-ink hover:bg-tactile-soft"
    >
      {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
