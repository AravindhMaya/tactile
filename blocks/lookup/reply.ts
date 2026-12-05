import type { Anchor } from "./text";

export interface AskContext {
  anchor: Anchor;
  /** The full assistant message the excerpt came from. */
  messageText: string;
  /** Earlier turns of this side thread only. */
  history: { role: "user" | "assistant"; text: string }[];
  /** Aborts when the reader presses Stop. */
  signal: AbortSignal;
}

/** Return the whole answer, a promise of it, or a stream of text chunks. */
export type OnAsk = (prompt: string, context: AskContext) => string | Promise<string> | AsyncIterable<string>;

export type ReplyStatus = "thinking" | "streaming" | "done" | "stopped" | "error";

/** Run one reply, reporting the text so far. Stop wins even if the source never settles. */
export async function runReply(source: () => ReturnType<OnAsk>, signal: AbortSignal, report: (status: ReplyStatus, text: string) => void) {
  let text = "";
  const stopped = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
  stopped.catch(() => {});
  const consume = async () => {
    const out = source();
    if (typeof out === "string" || !(Symbol.asyncIterator in out)) {
      text = await out;
      return;
    }
    for await (const chunk of out) {
      if (signal.aborted) return;
      text += chunk;
      report("streaming", text);
    }
  };
  report("thinking", text);
  try {
    await Promise.race([consume(), stopped]);
    report(signal.aborted ? "stopped" : "done", text);
  } catch {
    report(signal.aborted ? "stopped" : "error", text);
  }
}

interface Removable {
  id: string;
  messages: { status?: string }[];
}

/** Take a thread out. A reply that was still running is kept as stopped, so Undo offers Retry. */
export function takeOut<T extends Removable>(threads: T[], id: string): { rest: T[]; removed: T | null } {
  const found = threads.find((t) => t.id === id);
  if (!found) return { rest: threads, removed: null };
  const messages = found.messages.map((m) => (m.status === "thinking" || m.status === "streaming" ? { ...m, status: "stopped" } : m));
  return { rest: threads.filter((t) => t !== found), removed: { ...found, messages } };
}

/** Put it back, unless the same excerpt has been asked about again since. */
export function putBack<T extends Removable>(threads: T[], removed: T): T[] {
  return threads.some((t) => t.id === removed.id) ? threads : [...threads, removed];
}

function answer(prompt: string, quote: string) {
  const q = quote.length > 48 ? `${quote.slice(0, 48).trim()}…` : quote;
  if (/simpl/i.test(prompt)) return `In plain words, “${q}” means the screen responds first and checks with the server afterwards.`;
  if (/example/i.test(prompt)) return `For “${q}”: when you like a post, the heart fills at once. If saving fails, it empties again and says why.`;
  if (/matter/i.test(prompt)) return `“${q}” matters because waiting feels broken, while a visible, reversible update feels fast and honest.`;
  return `About “${q}”: this is a demo reply. Pass onAsk to connect your own model.`;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Stands in for a model so the preview works on its own. `speed` is words per second. */
export function demoReply(speed: number): OnAsk {
  return async function* (prompt, { anchor, signal }) {
    await wait(700);
    for (const word of answer(prompt, anchor.quote).split(/(?<= )/)) {
      if (signal.aborted) return;
      yield word;
      await wait(1000 / Math.max(1, speed));
    }
  };
}
