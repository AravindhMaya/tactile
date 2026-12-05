import type { SideThread } from "./useThreads";

/** Where an excerpt sits in a message. The surrounding text finds it again if offsets shift. */
export interface Anchor {
  messageId: string;
  quote: string;
  start: number;
  end: number;
  prefix: string;
  suffix: string;
}

const CONTEXT = 32;

/** Build an anchor from raw offsets, trimming whitespace at the edges. */
export function createAnchor(messageId: string, text: string, from: number, to: number): Anchor | null {
  const raw = text.slice(from, to);
  const quote = raw.trim();
  if (!quote) return null;
  const start = from + raw.indexOf(quote);
  const end = start + quote.length;
  return { messageId, quote, start, end, prefix: text.slice(Math.max(0, start - CONTEXT), start), suffix: text.slice(end, end + CONTEXT) };
}

/** Find the excerpt in (possibly edited or re-rendered) text. Best context match wins, then nearest. */
export function locate(anchor: Anchor, text: string): { start: number; end: number } | null {
  const { quote, prefix, suffix } = anchor;
  let best: { start: number; score: number; distance: number } | null = null;
  for (let at = text.indexOf(quote); at !== -1; at = text.indexOf(quote, at + 1)) {
    let before = 0;
    while (before < prefix.length && text[at - 1 - before] === prefix[prefix.length - 1 - before]) before++;
    let after = 0;
    while (after < suffix.length && text[at + quote.length + after] === suffix[after]) after++;
    const score = before + after;
    const distance = Math.abs(at - anchor.start);
    if (!best || score > best.score || (score === best.score && distance < best.distance)) best = { start: at, score, distance };
  }
  return best ? { start: best.start, end: best.start + quote.length } : null;
}

/** A DOM range for character offsets inside an element, across any number of text nodes. */
function rangeFor(el: Element, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let seen = 0;
  let opened = false;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const next = seen + node.length;
    if (!opened && start < next) {
      range.setStart(node, start - seen);
      opened = true;
    }
    if (opened && end <= next) {
      range.setEnd(node, end - seen);
      return range;
    }
    seen = next;
  }
  return null;
}

/** Where an anchor's excerpt is in the rendered conversation right now. */
export function anchorRange(root: HTMLElement | null, anchor: Anchor): Range | null {
  const el = root?.querySelector(`[data-message-id="${CSS.escape(anchor.messageId)}"]`);
  const at = el && locate(anchor, el.textContent ?? "");
  return at ? rangeFor(el, at.start, at.end) : null;
}

/** A ready-made thread on `quote`, for previews. Null if no assistant message contains it. */
export function seedThread(messages: ReadonlyArray<{ id: string; role: string; text: string }>, quote: string): SideThread | null {
  for (const m of messages) {
    // Matches the rendered textContent: paragraphs have nothing between them.
    const text = m.text.split("\n\n").join("");
    const at = m.role === "assistant" ? text.indexOf(quote) : -1;
    const anchor = at < 0 ? null : createAnchor(m.id, text, at, at + quote.length);
    if (!anchor) continue;
    const id = `${m.id}:${anchor.start}-${anchor.end}`;
    return {
      id,
      anchor,
      messageText: m.text,
      draft: "",
      messages: [
        { id: `${id}/0`, role: "user", text: "Explain simply" },
        { id: `${id}/1`, role: "assistant", status: "done", text: "It shows the result right away, then checks that it really happened." },
      ],
    };
  }
  return null;
}
