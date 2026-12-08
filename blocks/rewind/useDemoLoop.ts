import { useEffect, useRef } from "react";
import { animate, type AnimationPlaybackControls } from "motion/react";

interface Player {
  dragTo: (n: number | null) => void;
  moveTo: (n: number) => void;
  undo: () => void;
  len: number;
  keys: number[];
}

/** Demo loop: rewind, let the later messages fold away, undo. Returns the call that ends it for good. */
export function useDemoLoop(playing: boolean, signature: string, player: Player) {
  const touched = useRef(false);
  const demo = useRef(player);
  demo.current = player;
  useEffect(() => {
    if (!playing) return;
    let timer = 0;
    let anim: AnimationPlaybackControls | null = null;
    const after = (fn: () => void, ms: number) => {
      timer = window.setTimeout(() => !touched.current && fn(), ms);
    };
    const cycle = () => {
      const { len, keys } = demo.current;
      const to = keys[1] ?? Math.ceil(len / 3);
      anim = animate(len, to, {
        duration: 1.5,
        ease: [0.4, 0, 0.2, 1],
        onUpdate: (v) => !touched.current && demo.current.dragTo(Math.round(v)),
        onComplete: () =>
          after(() => {
            demo.current.dragTo(null);
            demo.current.moveTo(to);
            after(() => {
              demo.current.undo();
              after(cycle, 2400);
            }, 2600);
          }, 300),
      });
    };
    after(cycle, 1600);
    return () => {
      clearTimeout(timer);
      anim?.stop();
    };
  }, [playing, signature]);

  return () => {
    if (touched.current) return;
    touched.current = true;
    if (playing) demo.current.dragTo(null);
  };
}
