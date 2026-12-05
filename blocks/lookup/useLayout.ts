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
      setPlacement(place({ left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height }, { width: root.clientWidth, height: root.clientHeight }));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    root.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      root.removeEventListener("scroll", update, true);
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

/** Where each marker sits: in the reserved right margin, so it never covers words or re-wraps them. */
export function useMarkerSpots(rootRef: RefObject<HTMLElement | null>, threads: ReadonlyArray<SideThread>) {
  const [spots, setSpots] = useState<Spot[]>([]);
  // Only the set of excerpts matters, not their messages.
  const key = threads.map((t) => t.id).join("|");

  useLayoutEffect(() => {
    const root = rootRef.current;
    const view = root?.querySelector('[role="log"]');
    if (!root || !view) return;
    const update = () => {
      const box = root.getBoundingClientRect();
      const seen = view.getBoundingClientRect();
      const dot = root.clientWidth < GUTTER_FROM;
      const column = view.firstElementChild!;
      const margin = column.getBoundingClientRect().right - parseFloat(getComputedStyle(column).paddingRight) + 8 - root.clientLeft - box.left;
      const found = (
        threads.flatMap((t) => {
          const line = [...(anchorRange(root, t.anchor)?.getClientRects() ?? [])].at(-1);
          if (!line || line.top < seen.top || line.bottom > seen.bottom) return [];
          const y = (dot ? line.top : line.top + line.height / 2) - root.clientTop - box.top;
          return { id: t.id, x: dot ? line.right - root.clientLeft - box.left : margin, y, dot };
        })
      );
      setSpots(dot ? found : stack(found));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(view.firstElementChild ?? view);
    view.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      view.removeEventListener("scroll", update);
    };
  }, [rootRef, key]); // eslint-disable-line react-hooks/exhaustive-deps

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
    return () => {
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update);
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
