export type OrbForm = "ring" | "glass" | "pearl" | "wave" | "dots";
export type Colors = [string, string, string];

export interface Look {
  form: OrbForm;
  colors: Colors;
  /** Ring weight as a fraction of the size. */
  thickness: number;
  /** 0 to 1. */
  glow: number;
  halo: boolean;
  dark: boolean;
}

export interface Frame {
  energy: number;
  /** Drives outlines and waves. */
  phase: number;
  /** Colour sweep angle, radians. */
  spin: number;
  breath: number;
  /** Seconds, scaled by speed. */
  t: number;
}
