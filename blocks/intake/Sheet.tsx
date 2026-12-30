"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { ItemKind } from "./types";

/** A little drawing for each kind of material, all in one line weight. */
const ICONS: Record<ItemKind, ReactNode> = {
  page: <path d="M4 7h7M4 12h12M4 16h12M4 20h8" />,
  photo: <path d="M3 20l5-7 3.500 4.500 2-2.500 3.500 5zM14 8.500a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0z" />,
  email: <path d="M3.500 7.500h13v9h-13zM4 8l6 4.500L16 8M4 20.500h8" />,
  row: <path d="M3.500 7.500h13v12h-13zM3.500 11.500h13M3.500 15.500h13M8 7.500v12" />,
  call: <path d="M4 12v3M7 9.500v8M10 6.500v14M13 10v7M16 12v3" />,
};

/** One page, photo or record. `held` means it was set aside, with the dashed edge that means "needs you". */
export function Sheet({ image, kind, width, held = false, className = "" }: { image?: string; kind: ItemKind; width: number; held?: boolean; className?: string }) {
  const [broken, setBroken] = useState<string>();
  const real = image && broken !== image;
  return (
    <span
      data-sheet
      data-held={held || undefined}
      aria-hidden="true"
      style={{ width, "--r": `${Math.round(width * 0.18)}px` } as CSSProperties}
      className={`relative block aspect-[10/13] shrink-0 overflow-hidden rounded-(--r) bg-(--i-card) text-(--i-ink) ${held ? "border-[1.5px] border-dashed border-current/55 p-[2px]" : "ring-1 ring-current/15 ring-inset"} ${className}`}
    >
      {real ? (
        <img src={image} alt="" draggable={false} onError={() => setBroken(image)} className={`size-full object-cover object-top ${held ? "rounded-[calc(var(--r)-3px)]" : ""}`} />
      ) : (
        <svg viewBox="0 0 20 26" className="size-full opacity-60" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round">
          {ICONS[kind]}
        </svg>
      )}
    </span>
  );
}
