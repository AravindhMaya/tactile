"use client";

import { Fragment, useCallback, useId, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Detail from "./Detail";
import Footer from "./Footer";
import SourceCard, { type CardData } from "./SourceCard";
import SourcePill from "./SourcePill";
import StatusLine from "./StatusLine";
import { actionsOf, allSources, appsOf, calculatedOf, cleanSentences, clampBlur, clampTail, countUnsourced, isLive, isUnsourced, sourcesOf, tailWords, toStatus, webOf } from "./logic";
import type { AnswerAction, AnswerStatus, ConnectedApp, Sentence } from "./types";
import "./answer.css";

export interface AnswerProps {
  /** The answer so far. Add sentences as they arrive. */
  sentences: Sentence[];
  status?: AnswerStatus;
  /** Your own wording while working, e.g. "Checking the refund". */
  statusText?: string;
  /** Settle new sentences in. Left out, only while the answer is being written. */
  animate?: boolean;
  /** How soft new words start, in px (0 to 12). */
  blur?: number;
  /** How many closing words of each new sentence settle in (0 to 8). */
  tailWords?: number;
  /** Show the site name in each pill. Off leaves the icon alone. */
  showName?: boolean;
  /** Where source pills go: after each sentence, once at the end of each paragraph, or "stack": overlapped icons only after each sentence, collapsing to one pill at the paragraph end when every sentence in it shares a source. */
  pills?: "sentence" | "paragraph" | "stack";
  /** Next steps shown under a finished answer. */
  actions?: AnswerAction[];
  /** Apps the person has connected. Left out, the apps the sources were read from. */
  connected?: ConnectedApp[];
  /** When the sources were last checked, e.g. "2h ago". */
  checked?: string;
  /** The person asked to connect an app that was needed. */
  onConnect?: (name: string) => void;
  onStop?: () => void;
  onRetry?: () => void;
  /** Announce status changes to screen readers. */
  announce?: boolean;
  fill?: "light" | "dark";
  className?: string;
}

interface Open {
  id: string;
  narrow: boolean;
  pinned: boolean;
  page: number;
  pos: CSSProperties;
}

const CARD_ROOM = 240;

/** One answer: a status line, the text, and a source pill after each sentence that has one. */
export default function Answer({ sentences: raw, status: rawStatus = "done", statusText, animate, blur, tailWords: tailProp, showName = true, pills = "sentence", actions, connected, checked, onConnect, onStop, onRetry, announce = true, fill, className = "" }: AnswerProps) {
  const status = toStatus(rawStatus);
  const sentences = cleanSentences(raw);
  const tail = clampTail(tailProp);
  // Sentences already here when the answer first appears never animate.
  const [initial] = useState(sentences.length);
  const settle = animate ?? isLive(status);

  const [open, setOpen] = useState<Open | null>(null);
  const [detail, setDetail] = useState<"inline" | "sheet" | null>(null);
  const detailId = useId();
  const root = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    setOpen(null);
    setDetail(null);
  }, []);

  const openAt = useCallback((id: string, el: HTMLElement, pinned: boolean) => {
    window.clearTimeout(timer.current);
    anchor.current = el;
    const box = root.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const narrow = window.matchMedia("(max-width: 639px)").matches;
    let pos: CSSProperties = {};
    if (box && !narrow) {
      const width = Math.min(320, box.width - 8);
      const left = Math.min(Math.max(r.left - box.left - 12, 0), Math.max(box.width - width, 0));
      const flip = window.innerHeight - r.bottom < CARD_ROOM && r.top > CARD_ROOM;
      pos = flip ? { left, bottom: box.bottom - r.top + 8 } : { left, top: r.bottom - box.top + 8 };
    }
    setDetail(null);
    setOpen((prev) => ({ id, narrow, pinned, page: prev?.id === id ? prev.page : 0, pos }));
  }, []);

  const toggle = (id: string, el: HTMLElement) => {
    if (open?.id === id && open.pinned) close();
    else openAt(id, el, true);
  };
  const hoverStart = (id: string, el: HTMLElement) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => open?.pinned || openAt(id, el, false), 120);
  };
  const hoverEnd = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen((o) => (o && !o.pinned ? null : o)), 200);
  };

  useEffect(() => {
    if (!open && detail !== "sheet") return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (root.current?.contains(t) || document.querySelector(".an-sheet-wrap")?.contains(t)) return;
      close();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, detail, close]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toggleDetail = (el: HTMLElement) => {
    anchor.current = el;
    setOpen(null);
    setDetail((d) => (d ? null : window.matchMedia("(max-width: 639px)").matches ? "sheet" : "inline"));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || (!open && !detail)) return;
    e.stopPropagation();
    close();
    anchor.current?.focus();
  };

  const unsourced = countUnsourced(sentences);
  const sourceList = allSources(sentences);
  const nextSteps = actionsOf(actions);
  const apps = appsOf(connected, sourceList);
  const calculations = sentences.filter((s) => sourcesOf(s).length === 0 && calculatedOf(s)).map(calculatedOf);
  const finished = !isLive(status);
  const showFooter = finished && (sourceList.length > 0 || unsourced > 0 || nextSteps.length > 0);
  const detailBody = <Detail id={detailId} apps={apps} web={webOf(sourceList)} calculations={calculations} guesses={unsourced} onConnect={onConnect} />;
  const paragraphs: { start: number; items: Sentence[] }[] = [];
  sentences.forEach((s, i) => {
    const last = paragraphs[paragraphs.length - 1];
    if (!last || sentences[i - 1]?.break) paragraphs.push({ start: i, items: [s] });
    else last.items.push(s);
  });
  const cardFor = (id: string): CardData | null => {
    if (id === "none") return { kind: "none", count: unsourced };
    if (id.startsWith("g")) return { kind: "none", count: 1 };
    if (id.startsWith("p")) {
      const para = paragraphs.find((p) => `p${p.start}` === id);
      const merged = sourcesOf({ text: "", sources: para?.items.flatMap((s) => sourcesOf(s)) });
      return merged.length ? { kind: "source", sources: merged } : null;
    }
    const s = sentences[Number(id.replace("c", ""))];
    if (!s) return null;
    const sources = sourcesOf(s);
    return sources.length ? { kind: "source", sources } : { kind: "calc", note: calculatedOf(s) };
  };
  const data = open ? cardFor(open.id) : null;
  const card = open && data && (
    <SourceCard data={data} page={open.page} onPage={(page) => setOpen({ ...open, page })} sheet={open.narrow} onClose={() => { close(); anchor.current?.focus(); }} style={open.narrow ? undefined : open.pos} onPointerEnter={() => window.clearTimeout(timer.current)} onPointerLeave={hoverEnd} />
  );

  return (
    <div ref={root} data-theme={fill} className={`an-root ${className}`} style={{ "--an-blur": `${clampBlur(blur)}px` } as CSSProperties} onKeyDown={onKeyDown} aria-busy={isLive(status)}>
      <StatusLine status={status} text={statusText} onStop={onStop} onRetry={onRetry} announce={announce} />
      <div className="an-text">
        {paragraphs.map((para) => {
          const merged = sourcesOf({ text: "", sources: para.items.flatMap((s) => sourcesOf(s)) });
          const lists = para.items.map((s) => sourcesOf(s).map((x) => `${x.url}|${x.title}`));
          const shared = pills === "stack" && para.items.length > 1 && lists.every((l) => l.length > 0) && lists[0]!.some((k) => lists.every((l) => l.includes(k)));
          const atEnd = pills === "paragraph" || shared;
          const endIndex = para.start + para.items.length - 1;
          const pid = `p${para.start}`;
          return (
            <div key={para.start} className="an-p">
              {para.items.map((s, k) => {
                const i = para.start + k;
                const sources = sourcesOf(s);
                const calc = calculatedOf(s);
                const fresh = settle && i >= initial;
                const parts = fresh ? tailWords(s.text, tail) : null;
                const id = String(i);
                const inline = !atEnd;
                return (
                  <Fragment key={i}>
                    <span className="an-s" data-hl={(open?.id === "none" || detail) && isUnsourced(s) ? "true" : undefined}>
                      {parts ? (
                        <>
                          {parts.head}
                          {parts.head && parts.tail.length ? " " : ""}
                          {parts.tail.map((w, j) => (
                            <Fragment key={j}>
                              <span className="an-w">{w}</span>
                              {j < parts.tail.length - 1 ? " " : ""}
                            </Fragment>
                          ))}
                        </>
                      ) : (
                        s.text.trim()
                      )}
                    </span>
                    {inline && (sources.length > 0 || calc) && (
                      <SourcePill sources={sources} showName={showName} stack={pills === "stack"} open={open?.id === id} fresh={fresh} onToggle={(el) => toggle(id, el)} onHoverStart={(el) => hoverStart(id, el)} onHoverEnd={hoverEnd} />
                    )}
                    {finished && isUnsourced(s) && (
                      <SourcePill sources={[]} guess showName={showName} open={open?.id === `g${i}`} fresh={false} onToggle={(el) => toggle(`g${i}`, el)} onHoverStart={(el) => hoverStart(`g${i}`, el)} onHoverEnd={hoverEnd} />
                    )}
                    {open && !open.narrow && (open.id === id || open.id === `g${i}`) && card}
                    {" "}
                  </Fragment>
                );
              })}
              {atEnd && merged.length > 0 && (
                <>
                  <SourcePill sources={merged} showName={showName} stack={pills === "stack"} open={open?.id === pid} fresh={settle && endIndex >= initial} onToggle={(el) => toggle(pid, el)} onHoverStart={(el) => hoverStart(pid, el)} onHoverEnd={hoverEnd} />
                  {open?.id === pid && !open.narrow && card}
                </>
              )}
              {atEnd && para.items.map((s, k) => {
                const i = para.start + k;
                if (sourcesOf(s).length || !calculatedOf(s)) return null;
                return <SourcePill key={`c${i}`} sources={[]} showName={showName} open={open?.id === `c${i}`} fresh={settle && i >= initial} onToggle={(el) => toggle(`c${i}`, el)} onHoverStart={(el) => hoverStart(`c${i}`, el)} onHoverEnd={hoverEnd} />;
              })}
              {open && !open.narrow && open.id.startsWith("c") && para.items.some((_, k) => `c${para.start + k}` === open.id) && atEnd && card}
            </div>
          );
        })}
      </div>
      {showFooter && <Footer sources={sourceList} guesses={unsourced} checked={checked} actions={nextSteps} open={detail !== null} controls={detailId} onToggle={toggleDetail} />}
      {detail === "inline" && detailBody}
      {open?.id === "none" && !open.narrow && card}
      {detail === "sheet" && createPortal(<div className="an-sheet-wrap" data-theme={fill}><button type="button" className="an-backdrop" aria-label="Close" onClick={() => { close(); anchor.current?.focus(); }} /><div role="dialog" aria-label="Sources and apps" className="an-card an-detail-sheet" data-sheet="true"><div className="an-sheet-bar"><button type="button" className="an-btn" aria-label="Close" onClick={() => { close(); anchor.current?.focus(); }}><X size={18} aria-hidden="true" /></button></div>{detailBody}</div></div>, document.body)}
      {open?.narrow && card && createPortal(<div className="an-sheet-wrap" data-theme={fill}><button type="button" className="an-backdrop" aria-label="Close" onClick={() => { close(); anchor.current?.focus(); }} />{card}</div>, document.body)}
    </div>
  );
}
