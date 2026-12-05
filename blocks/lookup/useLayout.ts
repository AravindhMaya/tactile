import { useLayoutEffect, useState, type RefObject, useSyncExternalStore, useEffect, useRef } from "react";
import { place, type Placement, keyboardInset, GUTTER_FROM, stack } from "./geometry";
import { type Anchor, anchorRange } from "./text";
import type { SideThread } from "./useThreads";

/** Keeps the card attached to its excerpt through scrolling and resizing. */
export function usePlacement(rootRef: RefObject<HTMLElement | null>, anchor: Anchor) {
  const [placement, setPlacement] = useState<Placement | null>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => {
      const range = anchorRange(root, anchor);
      if (!range) return;
      const r = range.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      // A tall block scrolls with the page, so fit the card inside the part on screen.
      const top = Math.max(0, -box.top);
      const height = Math.min(root.clientHeight, window.innerHeight - box.top) - top;
      const next = place({ left: r.left - box.left, top: r.top - box.top - top, width: r.width, height: r.height }, { width: root.clientWidth, height });
      setPlacement({ ...next, offset: next.offset + (next.side === "below" ? top : root.clientHeight - top - height) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
    };
  }, [rootRef, anchor]);
  return placement;
}

export interface Spot {
  id: string;
  /** Block px. In the margin, level with the line; on narrow blocks, the end of the excerpt. */
  x: number;
  y: number;
  dot: boolean;
}

/** The part of the block that this element's scroll containers and the window actually show. */
function visibleArea(el: Element, root: Element) {
  let top = 0;
  let bottom = window.innerHeight;
  for (let node: Element | null = el.parentElement; node; node = node.parentElement) {
    if (node === root || /auto|scroll|hidden|clip/.test(getComputedStyle(node).overflowY)) {
      const r = node.getBoundingClientRect();
      top = Math.max(top, r.top);
      bottom = Math.min(bottom, r.bottom);
    }
    if (node === root) break;
  }
  return { top, bottom };
}

/** Room a marker needs to the right of an answer. */
const MARGIN = 64;

/**
 * Where each marker sits: in the margin to the right of its answer when there is room, otherwise
 * a dot on the excerpt. It never re-wraps your text.
 */
export function useMarkerSpots(rootRef: RefObject<HTMLElement | null>, threads: ReadonlyArray<SideThread>, version: number) {
  const [spots, setSpots] = useState<Spot[]>([]);
  // Only the set of excerpts matters, not their messages.
  const key = threads.map((t) => t.id).join("|");

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(() => update());
    const update = () => {
      const box = root.getBoundingClientRect();
      const found = threads.flatMap((t) => {
        const message = root.querySelector(`[data-message-id="${CSS.escape(t.anchor.messageId)}"]`);
        const line = [...(anchorRange(root, t.anchor)?.getClientRects() ?? [])].at(-1);
        if (!message || !line) return [];
        const seen = visibleArea(message, root);
        if (line.top < seen.top || line.bottom > seen.bottom) return [];
        const right = message.getBoundingClientRect().right;
        const dot = root.clientWidth < GUTTER_FROM || box.right - right < MARGIN - 8;
        const y = (dot ? line.top : line.top + line.height / 2) - root.clientTop - box.top;
        return { id: t.id, x: (dot ? line.right : right + 8) - root.clientLeft - box.left, y, dot };
      });
      setSpots([...found.filter((s) => s.dot), ...stack(found.filter((s) => !s.dot))]);
    };
    update();
    observer.observe(root);
    root.querySelectorAll("[data-message-id]").forEach((el) => observer.observe(el));
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
    };
  }, [rootRef, key, version]); // eslint-disable-line react-hooks/exhaustive-deps

  return spots;
}

const QUERY = "(max-width: 639px)";

const subscribe = (change: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
};

/** True on phone-sized viewports. False during server rendering. */
export function useIsNarrow() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}

export function useKeyboardInset(rootRef: RefObject<HTMLElement | null>) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    const root = rootRef.current;
    if (!view || !root) return;
    const update = () => setInset(keyboardInset(root.getBoundingClientRect(), view.offsetTop + view.height));
    update();
    view.addEventListener("resize", update);
    view.addEventListener("scroll", update);
    window.addEventListener("scroll", update, true);
    return () => {
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [rootRef]);
  return inset;
}

/**
 * Calls `onOutside` for a click that starts and ends outside the element. Scrolling is not a
 * click, and a text selection dragged out of the card does not close it.
 */
export function useOutsideClick(ref: RefObject<HTMLElement | null>, onOutside: (target: Node) => void) {
  const callback = useRef(onOutside);
  useEffect(() => {
    callback.current = onOutside;
  });
  useEffect(() => {
    let startedInside = false;
    const inside = (target: EventTarget | null) => !!ref.current?.contains(target as Node) || !!(target as Element | null)?.closest("[data-lookup-marker],[data-lookup-pill]");
    const down = (e: PointerEvent) => {
      startedInside = inside(e.target);
    };
    // Capture phase: runs before a button inside the card is re-rendered away.
    const click = (e: MouseEvent) => {
      if (!startedInside && !inside(e.target)) callback.current(e.target as Node);
      startedInside = false;
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("click", click, true);
    };
  }, [ref]);
}
