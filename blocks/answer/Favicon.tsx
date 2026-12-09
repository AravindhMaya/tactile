"use client";

import { useState } from "react";
import { iconUrl, initial, siteLabel } from "./logic";
import type { Source } from "./types";

/** The site's own icon, or its first letter when there isn't one. */
export default function Favicon({ source }: { source: Source }) {
  const url = iconUrl(source);
  const [failed, setFailed] = useState<string | null>(null);
  if (!url || failed === url) return <span className="an-fav" aria-hidden="true">{initial(siteLabel(source))}</span>;
  // A plain <img>: the icon comes from any site, so there is nothing to optimise ahead of time.
  return <img className="an-fav" src={url} alt="" width={16} height={16} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(url)} />;
}
