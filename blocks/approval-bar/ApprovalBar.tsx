"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Banknote, Bot, Check, ChevronDown, ChevronUp, CircleAlert, Clock, Code, Landmark, LoaderCircle, Mail, Users, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ContentView } from "./Content";
import { Actions } from "./Actions";
import { ScopeSwitch } from "./Scope";
import { receipt, safeScope, scopesFor, startingTicks } from "./logic";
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
  const [picked, setPicked] = useState<Scope>("once");
  const [ticked, setTicked] = useState(() => startingTicks(request));
  const [message, setMessage] = useState(request.content?.kind === "message" ? request.content.text : "");
  const reduced = useReducedMotion();
  const bodyId = useId();
  /** The status already answered, so a double press can't pay twice while your app catches up. */
  const answered = useRef<Status | null>(null);
  useEffect(() => {
    answered.current = null;
  }, [status]);
  const once = (act: () => void) => {
    if (answered.current === status) return;
    answered.current = status;
    act();
  };

  const scopes = scopesFor(request);
  const scope = safeScope(request, picked);
  const pending = status === "pending";
  const list = request.content?.kind === "list";
  const hasBody = Boolean(request.content || request.warning);
  const review = pending && hasBody && !expanded && (risky || list);

  const decide = (approved: boolean, as: Scope = scopeStyle === "button" ? "once" : scope) => {
    setPicked(as);
    once(() => onDecide?.({
      approved,
      scope: approved ? as : "once",
      ...(list && approved && { items: ticked }),
      ...(request.content?.kind === "message" && approved && { message }),
    }));
  };

  const Icon = { loading: LoaderCircle, pending: ICONS[request.icon], running: LoaderCircle, done: Check, denied: X, failed: CircleAlert, expired: Clock }[status];
  const spinning = status === "running" || status === "loading";
  const title = status === "loading" ? "Preparing request" : request.title;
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
    <div id={bodyId} className={`min-w-0 basis-full empty:hidden ${above ? "order-first" : "@md:order-last"}`}>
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
    <div style={tokens(fill)} data-theme={fill} data-status={status} className={`@container w-full min-w-0 [overflow-wrap:anywhere] rounded-[26px] border border-(--a-line) bg-(--a-card) p-2.5 text-(--a-ink) @md:rounded-[30px] ${scopeStyle === "button" ? "max-w-[660px]" : "max-w-[600px]"} ${className}`}>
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

        <Actions
          request={request} status={status} scopeStyle={scopeStyle} checkPosition={checkPosition} pressing={pressing}
          scope={scope} ticked={ticked.length} review={review} onPick={setPicked} onReview={() => setExpanded(true)}
          onDecide={decide} onRetry={onRetry && (() => once(onRetry))} onUndo={onUndo}
        />
      </div>
    </div>
  );
}
