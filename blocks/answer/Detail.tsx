"use client";

import { Calculator, CircleHelp, ExternalLink, Plug, PlugZap } from "lucide-react";
import Favicon from "./Favicon";
import { safeHref, siteLabel } from "./logic";
import type { ConnectedApp, Source } from "./types";

interface Props {
  id: string;
  apps: ConnectedApp[];
  /** Pages on the web the answer used. */
  web: Source[];
  calculations: string[];
  guesses: number;
  onConnect?: (name: string) => void;
}

/** Behind "4 sources": your connected apps and what was read, the web, what was worked out, and what has no source. */
export default function Detail({ id, apps, web, calculations, guesses, onConnect }: Props) {
  const used = apps.filter((a) => a.state === "used");
  const idle = apps.filter((a) => a.state === "idle");
  const off = apps.filter((a) => a.state === "off");
  return (
    <div id={id} className="an-detail">
      {used.length + idle.length + off.length > 0 && <p className="an-h">Your connected apps</p>}
      {used.map((a) => (
        <div key={a.name} className="an-row">
          <PlugZap size={14} aria-hidden="true" />
          <span className="an-grow">
            <span>{a.name}</span>
            {a.note && <span className="an-sub">{a.note}</span>}
          </span>
          <span className="an-sub">{a.access?.trim() || "read only"}</span>
        </div>
      ))}
      {idle.map((a) => (
        <div key={a.name} className="an-row" data-dim="true">
          <Plug size={14} aria-hidden="true" />
          <span className="an-grow">
            <span>{a.name}</span>
            <span className="an-sub">{a.note?.trim() || "Connected, not needed"}</span>
          </span>
        </div>
      ))}
      {off.map((a) => (
        <div key={a.name} className="an-row">
          <Plug size={14} aria-hidden="true" />
          <span className="an-grow">
            <span>{a.name} is not connected</span>
            {a.note && <span className="an-sub">{a.note}</span>}
          </span>
          {onConnect && (
            <button type="button" className="an-act an-small" onClick={() => onConnect(a.name)}>
              Connect
            </button>
          )}
        </div>
      ))}
      {web.length > 0 && <p className="an-h">The web</p>}
      {web.map((s) => {
        const href = safeHref(s.url);
        const body = (
          <>
            <Favicon source={s} />
            <span className="an-grow">
              <span>{siteLabel(s)}</span>
              <span className="an-sub">{s.title.trim()}</span>
            </span>
            {href && <ExternalLink size={13} aria-hidden="true" />}
          </>
        );
        return href ? (
          <a key={`${s.url}|${s.title}`} className="an-row an-rowlink" href={href} target="_blank" rel="noopener noreferrer">
            {body}
          </a>
        ) : (
          <div key={`${s.url}|${s.title}`} className="an-row">
            {body}
          </div>
        );
      })}
      {calculations.length > 0 && <p className="an-h">Worked out</p>}
      {calculations.map((c, i) => (
        <div key={i} className="an-row">
          <Calculator size={14} aria-hidden="true" />
          <span className="an-grow">{c}</span>
        </div>
      ))}
      {guesses > 0 && <p className="an-h">No source</p>}
      {guesses > 0 && (
        <div className="an-row">
          <CircleHelp size={14} aria-hidden="true" />
          <span className="an-grow">{guesses === 1 ? "1 statement was" : `${guesses} statements were`} written from general knowledge</span>
        </div>
      )}
    </div>
  );
}
