"use client";

import type { CSSProperties } from "react";
import { Calculator, ChevronLeft, ChevronRight, ExternalLink, FileSearch, X } from "lucide-react";
import Favicon from "./Favicon";
import { highlight, safeHref, siteLabel } from "./logic";
import type { Source } from "./types";

export type CardData =
  | { kind: "source"; sources: Source[] }
  | { kind: "calc"; note: string }
  | { kind: "none"; count: number };

interface Props {
  data: CardData;
  page: number;
  onPage: (page: number) => void;
  /** A phone: the card rises from the bottom and has a close button. */
  sheet?: boolean;
  onClose: () => void;
  style?: CSSProperties;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
}

/** What opens from a pill: the page, the exact passage, and a way to open it. */
export default function SourceCard({ data, page, onPage, sheet = false, onClose, style, onPointerEnter, onPointerLeave }: Props) {
  const label = data.kind === "source" ? "Source details" : data.kind === "calc" ? "How this was calculated" : "Statements without a source";
  return (
    <div role="dialog" aria-label={label} className="an-card" data-sheet={sheet} style={style} onPointerEnter={(e) => e.pointerType === "mouse" && onPointerEnter?.()} onPointerLeave={(e) => e.pointerType === "mouse" && onPointerLeave?.()}>
      {sheet && (
        <div className="an-sheet-bar">
          <button type="button" className="an-btn" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      {data.kind === "source" && <SourceBody sources={data.sources} page={page} onPage={onPage} />}
      {data.kind === "calc" && (
        <>
          <div className="an-head">
            <Calculator className="an-calc" aria-hidden="true" />
            <p className="an-title">Calculated</p>
          </div>
          <p className="an-meta">Worked out from the details above</p>
          <p className="an-passage">{data.note}</p>
          <p className="an-kind">Not read from a page</p>
        </>
      )}
      {data.kind === "none" && (
        <>
          <p className="an-title">No source</p>
          <p className="an-meta" style={{ marginLeft: 0 }}>
            {data.count === 1 ? "1 statement was" : `${data.count} statements were`} written from general knowledge
          </p>
          <p className="an-passage">Check {data.count === 1 ? "it" : "them"} before relying on {data.count === 1 ? "it" : "them"}.</p>
        </>
      )}
    </div>
  );
}

function SourceBody({ sources, page, onPage }: { sources: Source[]; page: number; onPage: (page: number) => void }) {
  const n = sources.length;
  const at = Math.min(Math.max(page, 0), n - 1);
  const s = sources[at];
  if (!s) return null;
  const href = safeHref(s.url);
  const [before, match, after] = highlight(s.passage ?? "", s.match);
  const meta = [siteLabel(s), s.date?.trim()].filter(Boolean).join(" · ");
  return (
    <>
      <div className="an-head">
        <Favicon key={s.url} source={s} />
        <p className="an-title">{s.title.trim() || siteLabel(s)}</p>
      </div>
      <p className="an-meta">{meta}</p>
      {s.passage?.trim() && (
        <p className="an-passage">
          {before}
          {match && <mark>{match}</mark>}
          {after}
        </p>
      )}
      <p className="an-kind">
        <FileSearch size={13} aria-hidden="true" />
        Read from a source
      </p>
      <div className="an-foot">
        {href ? (
          <a className="an-link" href={href} target="_blank" rel="noopener noreferrer">
            Open source
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : (
          <span />
        )}
        {n > 1 && (
          <span className="an-pager">
            <button type="button" className="an-btn" aria-label="Previous source" onClick={() => onPage((at + n - 1) % n)}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            {at + 1} of {n}
            <button type="button" className="an-btn" aria-label="Next source" onClick={() => onPage((at + 1) % n)}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </span>
        )}
      </div>
    </>
  );
}
