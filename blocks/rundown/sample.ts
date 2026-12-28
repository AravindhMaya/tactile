import type { Change, Routine } from "./types";

export const TITLE = "Fixed the login timeout";

/** A coding agent's finished run. */
export const CHANGES: Change[] = [
  { id: "column", title: "Dropped a database column", status: "review", before: ["users.legacy_token"], checked: false, note: "it looked unused." },
  { id: "session", title: "Made sessions last longer", where: "auth.ts", status: "review", undoable: true, before: ['maxAge: "30m"'], after: ['maxAge: "24h"'], checked: true, note: "tests pass with the new value.", linked: { count: 2, what: "tests" } },
  { id: "helper", title: "Deleted an old login helper", where: "legacyAuth.ts", status: "review", undoable: true, before: ["legacyAuth.ts (84 lines)"], checked: true, note: "nothing imports it." },
];

export const ROUTINE: Routine = {
  count: 11,
  summary: "Formatting, imports and tests",
  items: ["8 files formatted", "2 tests updated for the new session length", "1 unused import removed"],
};
