"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Banknote, Bot, Check, ChevronDown, ChevronUp, CircleAlert, Clock, Code, Landmark, LoaderCircle, Mail, Users, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ContentView } from "./Content";
import { HoldButton } from "./HoldButton";
import { ScopeMenu, ScopeMenuButton, ScopeSwitch } from "./Scope";
import { actionLabel, receipt, safeScope, scopesFor, startingTicks } from "./logic";
import { ui } from "./styles";
import type { ApprovalRequest, CheckPosition, Decision, DetailsPosition, IconName, Scope, ScopeStyle, Status } from "./types";

export type * from "./types";

export interface ApprovalBarProps {
  request: ApprovalRequest;
  /** Where the request is. Your app moves it on after onDecide. */
  status?: Status;
  scopeStyle?: ScopeStyle;
  /** Where the tick sits in the scope menu. */
  checkPosition?: CheckPosition;
  /** Details under the bar, or over it. */
  detailsPosition?: DetailsPosition;
  /** Show the details to begin with. Pass false for a slim bar. */
  defaultOpen?: boolean;
  fill?: "light" | "dark";
  /** Draw a button as being pressed, for demos. */
  pressing?: "approve" | "deny";
  /** Announce status changes to screen readers. */
  announce?: boolean;
  onDecide?: (decision: Decision) => void;
  onRetry?: () => void;
  /** Take back an "always allow", or reopen in a demo. */
  onUndo?: () => void;
  className?: string;
}

const ICONS: Record<IconName, typeof Code> = { code: Code, money: Banknote, bank: Landmark, mail: Mail, robot: Bot, users: Users };

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [
    `--a-${k}`,
    fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`,
  ]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}

/** Remount with a new `key` when the request changes, so ticks and edits start fresh. */
export default function ApprovalBar({ request, status = "pending", scopeStyle = "button", defaultOpen = true, checkPosition = "start", detailsPosition = "below", fill, pressing, announce = true, onDecide, onRetry, onUndo, className = "" }: ApprovalBarProps) {
  const risky = request.risk === "high";
  const [expanded, setExpanded] = useState(defaultOpen);
  const [menu, setMenu] = useState(false);
  const [picked, setPicked] = useState<Scope>("once");
  const [ticked, setTicked] = useState(() => startingTicks(request));
  const [message, setMessage] = useState(request.content?.kind === "message" ? request.content.text : "");
  const reduced = useReducedMotion();
  const bodyId = useId();
  const actions = useRef<HTMLDivElement>(null);
  const closeMenu = () => {
    setMenu(false);
    actions.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
  };
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (!actions.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menu]);

  const scopes = scopesFor(request);
  const scope = safeScope(request, picked);
  const pending = status === "pending";
  const list = request.content?.kind === "list";
  const hasBody = Boolean(request.content || request.warning);
  const review = pending && hasBody && !expanded && (risky || list);
  const label = actionLabel(request, scope, scopeStyle, ticked.length);
  const empty = list && ticked.length === 0;
  const useMenu = scopes.length > 1 && scopeStyle === "menu";
  /** "Always allow for this task" as its own button; the main one then only means once. */
  const taskButton = scopeStyle === "button" && scopes.includes("task");

  const decide = (approved: boolean, as: Scope = scopeStyle === "button" ? "once" : scope) => {
    setMenu(false);
    setPicked(as);
    onDecide?.({
      approved,
      scope: approved ? as : "once",
      ...(list && approved && { items: ticked }),
      ...(request.content?.kind === "message" && approved && { message }),
    });
  };

  const Icon = { loading: LoaderCircle, pending: ICONS[request.icon], running: LoaderCircle, done: Check, denied: X, failed: CircleAlert, expired: Clock }[status];
  const spinning = status === "running" || status === "loading";
  const title = {
    loading: "Preparing request",
    pending: request.title,
    running: request.title,
    done: request.title,
    denied: request.title,
    failed: request.title,
    expired: request.title,
  }[status];
  const meta = {
    loading: "One moment",
    pending: request.meta,
    running: "Approved, working on it",
    done: receipt(request, scope),
    denied: "Denied, nothing changed",
    failed: "It didn’t go through",
    expired: "Expired before anyone answered",
  }[status];

  const above = detailsPosition === "above";
  const details = (
    <div id={bodyId} className={`basis-full empty:hidden ${above ? "order-first" : "@md:order-last"}`}>
      {expanded && hasBody && status !== "loading" && (
        <motion.div initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={`rounded-[20px] bg-(--a-soft) px-4 py-3.5`}>
          {request.content && <ContentView content={request.content} ticked={ticked} onTick={setTicked} message={message} onMessage={setMessage} locked={!pending} />}
          {request.warning && (
            <p className={`m-0 flex items-start gap-1.5 text-[13px] ${request.content ? "mt-2.5" : ""} ${ui.warn}`}>
              <CircleAlert size={15} aria-hidden className="mt-0.5 shrink-0" />
              {request.warning}
            </p>
          )}
        </motion.div>
      )}
    </div>
  );

  return (
    <div style={tokens(fill)} data-theme={fill} data-status={status} className={`@container w-full min-w-0 max-w-[600px] rounded-[26px] border border-(--a-line) bg-(--a-card) p-2.5 text-(--a-ink) @md:rounded-[30px] ${scopeStyle === "button" ? "!max-w-[660px]" : ""} ${className}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--a-soft)">
          <Icon size={18} aria-hidden className={spinning && !reduced ? "animate-spin" : undefined} />
        </span>
        <div className={`min-w-0 flex-1 ${scopeStyle === "button" ? "basis-0 @md:basis-[120px]" : "basis-0"}`} aria-live={announce ? "polite" : "off"}>
          <div className="text-[15px] font-medium leading-5">{title}</div>
          <div className={`text-[13px] tabular-nums ${status === "failed" ? ui.warn : ui.muted}`}>{meta}</div>
        </div>
        {hasBody && status !== "loading" && (
          <button type="button" aria-label={expanded ? "Hide details" : "Show details"} aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)} className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-(--a-soft) @md:size-10 ${ui.focus}`}>
            {expanded ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
          </button>
        )}

        {/* Narrow: details first, then the choices at the bottom, within thumb reach. */}
        {pending && !review && scopes.length > 1 && scopeStyle === "switch" && (
          <div className="basis-full @md:order-last">
            <ScopeSwitch scopes={scopes} value={scope} covers={request.covers} onChange={setPicked} />
          </div>
        )}
        {details}

        <div ref={actions} className="relative flex basis-full flex-wrap items-center justify-end gap-1.5 empty:hidden @md:ml-auto @md:basis-auto">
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
                <button type="button" className={`${ui.primary} flex-[2] @md:flex-none`} onClick={() => setExpanded(true)}>
                  Review
                </button>
              ) : risky ? (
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
            <ScopeMenu scopes={scopes} value={scope} covers={request.covers} checkPosition={checkPosition} onClose={closeMenu} onChange={(v) => { setPicked(v); closeMenu(); }} />
          )}
        </div>
      </div>
    </div>
  );
}
