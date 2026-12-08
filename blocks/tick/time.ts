const pad = (n: number) => String(n).padStart(2, "0");

/** 305 -> "05:05". Hours appear from 100 minutes, or always with `hours`. */
export function formatTime(seconds: number, hours = false): string {
  const s = seconds % 60;
  if (!hours && seconds < 6000) return `${pad(Math.floor(seconds / 60))}:${pad(s)}`;
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(s)}`;
}
