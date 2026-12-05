import { useCallback, useEffect, useState, type RefObject, useLayoutEffect } from "react";
import { createAnchor, type Anchor, anchorRange } from "./text";

export interface Picked {
  anchor: Anchor;
  /** Pill position inside the block, in px. */
  x: number;
  y: number;
}

const PILL = { half: 68, height: 36, gap: 8 };

/** The excerpt a range covers and where its button goes, if it is a valid, visible pick. */
export function pickRange(root: HTMLElement, range: Range): Picked | null {
  const start = range.startContainer.parentElement?.closest<HTMLElement>("[data-message-id]");
  // Only a selection inside a single assistant message counts.
  if (!start || !root.contains(start) || !start.contains(range.endContainer)) return null;
  const before = document.createRange();
  before.selectNodeContents(start);
  before.setEnd(range.startContainer, range.startOffset);
  const from = before.toString().length;
  const anchor = createAnchor(start.dataset.messageId!, start.textContent ?? "", from, from + range.toString().length);
  if (!anchor) return null;
  const box = root.getBoundingClientRect();
  const rect = range.getBoundingClientRect();
  if (rect.bottom < box.top || rect.top > box.bottom) return null;
  const above = rect.top - box.top - PILL.height - PILL.gap;
  // Touch devices draw their own menu above a selection, so the pill goes below it there.
  const below = rect.bottom - box.top + PILL.gap * 2;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  return {
    anchor,
    x: Math.min(box.width - PILL.half - PILL.gap, Math.max(PILL.half + PILL.gap, rect.left + rect.width / 2 - box.left)),
    y: !touch && above >= PILL.gap ? above : below,
  };
}

/** Watches the browser selection (mouse, touch or keyboard) inside the block. */
export function useSelection(rootRef: RefObject<HTMLElement | null>) {
  const [picked, setPicked] = useState<Picked | null>(null);

  const clear = useCallback(() => {
    window.getSelection()?.removeAllRanges();
    setPicked(null);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let dragging = false;
    const update = () => {
      const s = window.getSelection();
      setPicked(!dragging && s && s.rangeCount && !s.isCollapsed ? pickRange(root, s.getRangeAt(0)) : null);
    };
    // Wait for the pointer to lift, so the pill does not chase the drag.
    const down = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-lookup-pill]")) dragging = true;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      update();
    };
    root.addEventListener("pointerdown", down);
    // Capture on window: the chat, or the page around it, may be what scrolls.
    window.addEventListener("scroll", update, true);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    document.addEventListener("selectionchange", update);
    window.addEventListener("resize", update);
    return () => {
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("scroll", update, true);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      document.removeEventListener("selectionchange", update);
      window.removeEventListener("resize", update);
    };
  }, [rootRef]);

  return { picked, clear };
}

/** Keyboard route: select a whole paragraph. */
export function selectContents(el: Element) {
  window.getSelection()?.selectAllChildren(el);
}

/** Bumps when answer text changes (streaming, re-rendered Markdown), so notes can re-find it. */
export function useContentVersion(rootRef: RefObject<HTMLElement | null>) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const answer = (node: Node) => {
      const el = node instanceof Element ? node : node.parentElement;
      return !!el?.closest("[data-message-id]") || !!el?.querySelector("[data-message-id]");
    };
    // Our own overlays sit outside answers, so they never trigger this.
    const observer = new MutationObserver((records) => {
      if (records.some((r) => (r.target !== root && !!(r.target instanceof Element ? r.target : r.target.parentElement)?.closest("[data-message-id]")) || [...r.addedNodes].some(answer))) setVersion((v) => v + 1);
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [rootRef]);
  return version;
}

const NAME = "tactile-lookup";

/** Mid grey reads on light and dark; the underline keeps it distinct from a text selection. */
export const HIGHLIGHT_CSS = `::highlight(${NAME}){background-color:rgba(128,130,135,.28);text-decoration:underline 2px rgba(128,130,135,.9)}
[data-lookup-marked]{text-decoration:underline dotted}`;

/**
 * Paints excerpts with the CSS Custom Highlight API, so no elements are added and copy,
 * offsets and line wrapping stay untouched. Older browsers underline the paragraph instead.
 */
export function useHighlights(rootRef: RefObject<HTMLElement | null>, anchors: ReadonlyArray<Anchor>, content: unknown) {
  useLayoutEffect(() => {
    const ranges = anchors.flatMap((a) => anchorRange(rootRef.current, a) ?? []);
    if (typeof Highlight === "undefined") {
      const marked = ranges.flatMap((r) => r.startContainer.parentElement ?? []);
      marked.forEach((el) => el.setAttribute("data-lookup-marked", ""));
      return () => marked.forEach((el) => el.removeAttribute("data-lookup-marked"));
    }
    // One shared registry entry, so several blocks on a page do not overwrite each other.
    const highlight = CSS.highlights.get(NAME) ?? new Highlight();
    CSS.highlights.set(NAME, highlight);
    ranges.forEach((r) => highlight.add(r));
    return () => ranges.forEach((r) => highlight.delete(r));
  }, [rootRef, anchors, content]);
}
