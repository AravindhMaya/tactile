// Draws one frame of the orb on a 2D canvas. The context is already scaled to CSS pixels.
import { dots } from "./dots";
import { glass } from "./glass";
import { pearl } from "./pearl";
import { ring } from "./ring";
import type { Frame, Look, OrbForm } from "./types";
import { rgba } from "./utils";
import { wave } from "./wave";

export type { Colors, Frame, Look, OrbForm } from "./types";

const FORMS: Record<OrbForm, (ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) => void> = { ring, glass, pearl, wave, dots };

export function paint(ctx: CanvasRenderingContext2D, px: number, look: Look, frame: Frame) {
  ctx.clearRect(0, 0, px, px);
  if (look.halo) {
    const g = ctx.createRadialGradient(px / 2, px / 2, px * 0.12, px / 2, px / 2, px * 0.5);
    const a = (look.dark ? 0.3 : 0.18) * (0.35 + frame.energy);
    g.addColorStop(0, rgba(look.colors[1], a));
    g.addColorStop(1, rgba(look.colors[1], 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  FORMS[look.form](ctx, px, look, frame);
  ctx.restore();
}
