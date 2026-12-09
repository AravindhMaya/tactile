"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, RotateCcw, Square } from "lucide-react";
import { isLive, spoken, statusText } from "./logic";
import type { AnswerStatus } from "./types";

interface Props {
  status: AnswerStatus;
  /** Your own wording while working, e.g. "Checking the refund". */
  text?: string;
  onStop?: () => void;
  onRetry?: () => void;
  announce?: boolean;
}

/** A short line above the answer. It folds away when the answer is simply done. */
export default function StatusLine({ status, text, onStop, onRetry, announce = true }: Props) {
  // "Done" shows for a moment after a live answer finishes, then folds away.
  const [seen, setSeen] = useState(status);
  const [flash, setFlash] = useState(false);
  if (seen !== status) {
    setSeen(status);
    setFlash(isLive(seen) && status === "done");
  }
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(false), 1500);
    return () => window.clearTimeout(id);
  }, [flash]);

  const live = isLive(status);
  const open = live || flash || status === "stopped" || status === "cutoff";
  const tone = status === "cutoff" ? "warn" : status === "done" ? "ok" : undefined;
  return (
    <div className="an-status" data-open={open}>
      <div>
        <div className="an-status-row" data-tone={tone}>
          {status === "waiting" && (
            <span className="an-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          {(status === "working" || status === "writing") && <span className="an-spin" aria-hidden="true" />}
          {status === "done" && <Check size={14} aria-hidden="true" />}
          {status === "stopped" && <Square size={12} aria-hidden="true" />}
          {status === "cutoff" && <CircleAlert size={14} aria-hidden="true" />}
          <span aria-hidden="true">{statusText(status, live ? text : undefined)}{live && status !== "waiting" ? "…" : ""}</span>
          {live && onStop && (
            <button type="button" className="an-btn" aria-label="Stop" onClick={onStop} tabIndex={open ? 0 : -1}>
              <Square size={11} fill="currentColor" aria-hidden="true" />
            </button>
          )}
          {status === "cutoff" && onRetry && (
            <button type="button" className="an-btn" onClick={onRetry} tabIndex={open ? 0 : -1}>
              <RotateCcw size={12} aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      </div>
      {announce && (
        <span className="an-sr" role="status">
          {open ? spoken(status) : ""}
        </span>
      )}
    </div>
  );
}
