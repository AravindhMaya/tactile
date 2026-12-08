"use client";

import { useEffect, useRef, useState } from "react";
import { HoldButton } from "./HoldButton";
import { ScopeMenu, ScopeMenuButton } from "./Scope";
import { actionLabel, scopesFor } from "./logic";
import { ui } from "./styles";
import type { ApprovalRequest, CheckPosition, Scope, ScopeStyle, Status } from "./types";

interface Props {
  request: ApprovalRequest;
  status: Status;
  scopeStyle: ScopeStyle;
  checkPosition: CheckPosition;
  pressing?: "approve" | "deny";
  /** The scope picked in the menu or switch. */
  scope: Scope;
  /** How many list items are ticked. */
  ticked: number;
  /** Details are closed and must be seen first. */
  review: boolean;
  onPick: (scope: Scope) => void;
  onReview: () => void;
  onDecide: (approved: boolean, as?: Scope) => void;
  onRetry?: () => void;
  onUndo?: () => void;
}

/** The buttons for each status, and the scope menu that belongs to them. */
export function Actions({ request, status, scopeStyle, checkPosition, pressing, scope, ticked, review, onPick, onReview, onDecide, onRetry, onUndo }: Props) {
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menu]);
  const closeMenu = () => {
    setMenu(false);
    box.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
  };

  const pending = status === "pending";
  const scopes = scopesFor(request);
  const useMenu = scopes.length > 1 && scopeStyle === "menu";
  /** "Always allow for this task" as its own button; the main one then only means once. */
  const taskButton = scopes.length > 1 && scopeStyle === "button";
  const label = actionLabel(request, scope, scopeStyle, ticked);
  const empty = request.content?.kind === "list" && ticked === 0;
  const decide = (approved: boolean, as?: Scope) => {
    setMenu(false);
    onDecide(approved, as);
  };

  return (
    <div ref={box} className="relative flex basis-full flex-wrap items-center justify-end gap-1.5 empty:hidden @md:ml-auto @md:basis-auto">
      {pending && (
        <>
          <button type="button" className={`${ui.secondary} flex-1 @md:flex-none ${pressing === "deny" ? "scale-95 bg-(--a-soft)" : ""}`} onClick={() => decide(false)}>
            Deny
          </button>
          {!review && taskButton && (
            <button type="button" className={`${ui.secondary} order-first basis-full @md:order-none @md:basis-auto`} onClick={() => decide(true, "task")}>
              Always allow for this task
            </button>
          )}
          {review ? (
            <button type="button" className={`${ui.primary} flex-[2] @md:flex-none`} onClick={onReview}>
              Review
            </button>
          ) : request.risk === "high" ? (
            <HoldButton label={label} disabled={empty} pressed={pressing === "approve"} onConfirm={() => decide(true)} />
          ) : (
            <span className={`flex flex-[2] gap-0.5 transition-transform @md:flex-none ${pressing === "approve" ? "scale-95" : ""}`}>
              <button type="button" disabled={empty} className={`${ui.primary} flex-1 ${useMenu ? "!rounded-r-md" : ""}`} onClick={() => decide(true)}>
                {label}
              </button>
              {useMenu && <ScopeMenuButton open={menu} onToggle={() => setMenu(!menu)} />}
            </span>
          )}
        </>
      )}
      {status === "failed" && onRetry && (
        <button type="button" className={`${ui.primary} flex-1 @md:flex-none`} onClick={onRetry}>
          Try again
        </button>
      )}
      {(status === "done" || status === "denied") && onUndo && (
        <button type="button" className={`${ui.secondary} flex-1 @md:flex-none`} onClick={onUndo}>
          {status === "done" && scope === "always" ? "Undo always" : "Reset"}
        </button>
      )}
      {pending && !review && useMenu && menu && (
        <ScopeMenu scopes={scopes} value={scope} covers={request.covers} checkPosition={checkPosition} onClose={closeMenu} onChange={(v) => { onPick(v); closeMenu(); }} />
      )}
    </div>
  );
}
