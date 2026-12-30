/** How a sheet gets from one place in the block to another. */
interface Flight {
  root: HTMLElement;
  from: DOMRect;
  to: HTMLElement;
  /** Goes a little way into the slot first, then comes back: it was refused. */
  refused?: boolean;
  duration?: number;
}

/**
 * Sends a copy of the sheet in `to` across from `from`, and shows the real one when it lands.
 * The copy sits inside the block, so it keeps the block's colours and scrolls with it.
 */
export function fly({ root, from, to, refused = false, duration = 480 }: Flight): void {
  const sheet = to.matches("[data-sheet]") ? to : to.querySelector<HTMLElement>("[data-sheet]");
  if (!sheet || from.width === 0) return;
  const home = root.getBoundingClientRect();
  const end = sheet.getBoundingClientRect();
  if (end.width === 0) return;
  // The page may be drawing the block larger or smaller than it is, and the copy inside it is scaled too.
  const zoom = home.width / root.offsetWidth || 1;
  const at = (box: DOMRect, down = 0) => `translate(${(box.left - home.left) / zoom}px, ${(box.top - home.top + down) / zoom}px) scale(${box.width / end.width})`;

  const copy = sheet.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, { position: "absolute", left: "0", top: "0", zIndex: "2", transformOrigin: "0 0", pointerEvents: "none", width: `${end.width / zoom}px`, visibility: "visible" });
  root.append(copy);
  sheet.style.visibility = "hidden";

  const frames = refused ? [{ transform: at(from) }, { transform: at(from, from.height * 0.4), offset: 0.35 }, { transform: at(from), offset: 0.6 }, { transform: at(end) }] : [{ transform: at(from) }, { transform: at(end) }];
  const land = () => {
    copy.remove();
    sheet.style.visibility = "";
  };
  const flight = copy.animate(frames, { duration: refused ? duration * 1.7 : duration, easing: refused ? "ease-in-out" : "cubic-bezier(.3,.7,.2,1)" });
  flight.onfinish = land;
  flight.oncancel = land;
}
