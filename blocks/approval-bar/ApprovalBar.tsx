"use client";

import { useId, useState, type CSSProperties } from "react";
import { Banknote, Bot, Check, ChevronDown, ChevronUp, CircleAlert, Clock, Code, Landmark, LoaderCircle, Mail, Users, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ContentView } from "./Content";
import { HoldButton } from "./HoldButton";
import { ScopeMenu, ScopeMenuButton, ScopeSwitch } from "./Scope";
import { actionLabel, receipt, safeScope, scopesFor, startingTicks } from "./logic";
import { ui } from "./styles";
import type { ApprovalRequest, Decision, IconName, Scope, ScopeStyle, Status } from "./types";

export type * from "./types";

export interface ApprovalBarProps {
  request: ApprovalRequest;
  /** Where the request is. Your app moves it on after onDecide. */
  status?: Status;
  scopeStyle?: ScopeStyle;
  /** Show the details to begin with. Pass false for a slim bar. */
  defaultOpen?: boolean;
  fill?: "light" | "dark";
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
export default function ApprovalBar({ request, status = "pending", scopeStyle = "menu", defaultOpen = true, fill, onDecide, onRetry, onUndo, className = "" }: ApprovalBarProps) {
  const risky = request.risk === "high";
  const [expanded, setExpanded] = useState(defaultOpen);
  const [menu, setMenu] = useState(false);
  const [picked, setPicked] = useState<Scope>("once");
  const [ticked, setTicked] = useState(() => startingTicks(request));
  const [message, setMessage] = useState(request.content?.kind === "message" ? request.content.text : "");
  const reduced = useReducedMotion();
  const bodyId = useId();

  const scopes = scopesFor(request);
  const scope = safeScope(request, picked);
  const pending = status === "pending";
  const list = request.content?.kind === "list";
  const hasBody = Boolean(request.content || request.warning);
  const review = pending && hasBody && !expanded && (risky || list);
  const label = actionLabel(request, scope, scopeStyle, ticked.length);
  const empty = list && ticked.length === 0;
  const useMenu = scopes.length > 1 && scopeStyle === "menu";

  const decide = (approved: boolean) => {
    setMenu(false);
    onDecide?.({
      approved,
      scope: approved ? scope : "once",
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

  return (
    <div style={tokens(fill)} data-theme={fill} data-status={status} className={`@container w-full min-w-0 max-w-[600px] rounded-[30px] border border-(--a-line) bg-(--a-card) p-2.5 text-(--a-ink) ${className}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--a-soft)">
          <Icon size={18} aria-hidden className={spinning && !reduced ? "animate-spin" : undefined} />
        </span>
        <div className="min-w-0 flex-1 basis-[150px]" aria-live="polite">
          <div className="text-[15px] font-medium leading-5">{title}</div>
          <div className={`text-[13px] tabular-nums ${status === "failed" ? ui.warn : ui.muted}`}>{meta}</div>
        </div>

        <div className="ml-auto flex w-full items-center justify-end gap-1.5 @md:w-auto">
          {hasBody && status !== "loading" && (
            <button type="button" aria-label={expanded ? "Hide details" : "Show details"} aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)} className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-(--a-soft) @md:size-10 ${ui.focus}`}>
              {expanded ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
            </button>
          )}
          {pending && (
            <>
              <button type="button" className={ui.secondary} onClick={() => decide(false)}>
                Deny
              </button>
              {review ? (
                <button type="button" className={`${ui.primary} flex-1 @md:flex-none`} onClick={() => setExpanded(true)}>
                  Review
                </button>
              ) : risky ? (
                <HoldButton label={label} disabled={empty} onConfirm={() => decide(true)} />
              ) : (
                <span className="flex flex-1 gap-0.5 @md:flex-none">
                  <button type="button" disabled={empty} className={`${ui.primary} flex-1 ${useMenu ? "!rounded-r-md" : ""}`} onClick={() => decide(true)}>
                    {label}
                  </button>
                  {useMenu && <ScopeMenuButton open={menu} onToggle={() => setMenu(!menu)} />}
                </span>
              )}
            </>
          )}
          {status === "failed" && onRetry && (
            <button type="button" className={ui.primary} onClick={onRetry}>
              Try again
            </button>
          )}
          {(status === "done" || status === "denied") && onUndo && (
            <button type="button" className={ui.secondary} onClick={onUndo}>
              {status === "done" && scope === "always" ? "Undo always" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {pending && !review && scopes.length > 1 && (scopeStyle === "switch" ? (
        <div className="mt-2.5">
          <ScopeSwitch scopes={scopes} value={scope} covers={request.covers} onChange={setPicked} />
        </div>
      ) : menu ? (
        <div className="mt-2.5">
          <ScopeMenu scopes={scopes} value={scope} covers={request.covers} onClose={() => setMenu(false)} onChange={(s) => { setPicked(s); setMenu(false); }} />
        </div>
      ) : null)}

      <div id={bodyId}>
        {expanded && hasBody && status !== "loading" && (
          <motion.div initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2.5 rounded-[20px] bg-(--a-soft) px-4 py-3.5">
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
    </div>
  );
}
