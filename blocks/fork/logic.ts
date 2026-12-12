import type { ForkAnswer, ForkLook, ForkOption, ForkQuestion, ForkType } from "./types.ts";

const isText = (v: unknown): v is string => typeof v === "string";

/** Messy input in, a usable option list out: bad entries and repeated ids are dropped. */
export function optionsOf(q: ForkQuestion): ForkOption[] {
  const seen = new Set<string>();
  const out: ForkOption[] = [];
  for (const o of Array.isArray(q.options) ? q.options : []) {
    if (!o || !isText(o.id) || !isText(o.label) || !o.label.trim() || seen.has(o.id)) continue;
    seen.add(o.id);
    out.push({ id: o.id, label: o.label, effect: isText(o.effect) ? o.effect : undefined, detail: isText(o.detail) ? o.detail : undefined });
  }
  return out;
}

/** The format to show. Say it with `type`, or let the data decide. */
export function typeOf(q: ForkQuestion): ForkType {
  const has = optionsOf(q).length > 0;
  if (q.type === "text" || !has) return "text";
  if (q.type === "one" || q.type === "many") return q.type;
  return q.multiple ? "many" : "one";
}

/** Recommended ids that exist. A single choice keeps at most one. */
export function recommendedIds(q: ForkQuestion): string[] {
  const real = new Set(optionsOf(q).map((o) => o.id));
  const asked = ([] as unknown[]).concat(q.recommended ?? []).filter((id): id is string => isText(id) && real.has(id));
  return typeOf(q) === "many" ? [...new Set(asked)] : asked.slice(0, 1);
}

/** The text that starts in a "text" field. */
export const startingText = (q: ForkQuestion) => (typeOf(q) === "text" && isText(q.suggestion) ? q.suggestion : "");

/** What a question needs before it can be sent, or null when it is ready. */
export function problem(q: ForkQuestion, ids: string[], text: string): string | null {
  const typed = text.trim().length > 0;
  const kind = typeOf(q);
  if (kind === "text") return typed ? null : "Enter an answer, or skip.";
  if (kind === "many") return ids.length > 0 || typed ? null : "Pick at least one, or skip.";
  return ids.length > 0 || typed ? null : "Pick one, or skip.";
}

export function buildAnswer(q: ForkQuestion, ids: string[], text: string): ForkAnswer {
  const typed = text.trim();
  if (typeOf(q) === "text") return { ids: [], text: typed };
  const real = new Set(optionsOf(q).map((o) => o.id));
  const kept = ids.filter((id) => real.has(id));
  if (typeOf(q) === "one" && typed) return { ids: [], text: typed };
  return typed ? { ids: kept, text: typed } : { ids: kept };
}

export function buttonLabel(q: ForkQuestion, ids: string[], text: string): string {
  if (isText(q.cta) && q.cta.trim() && !(typeOf(q) === "one" && text.trim())) return q.cta;
  if (typeOf(q) === "text" || (typeOf(q) === "one" && text.trim())) return "Send answer";
  if (typeOf(q) === "many") return `Continue with ${ids.length + (text.trim() ? 1 : 0)}`;
  return "Continue";
}

function list(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The answer in words, for the receipt and the Line view. */
export function describe(q: ForkQuestion, ids: string[], text = ""): string {
  const byId = new Map(optionsOf(q).map((o) => [o.id, o.label]));
  const labels = ids.map((id) => byId.get(id)).filter((l): l is string => Boolean(l));
  const typed = text.trim();
  if (typed) labels.push(`“${typed}”`);
  return list(labels);
}

/** What happens if the highlighted option goes ahead. Shown under a Line. */
export function effectOf(q: ForkQuestion, ids: string[]): string | undefined {
  const byId = new Map(optionsOf(q).map((o) => [o.id, o.effect]));
  return ids.map((id) => byId.get(id)).find(Boolean);
}

export function receiptText(q: ForkQuestion, answer: ForkAnswer): string {
  const recommended = recommendedIds(q);
  const same = answer.ids.length > 0 && !answer.text && answer.ids.length === recommended.length && answer.ids.every((id) => recommended.includes(id));
  if (typeOf(q) === "text") return `You entered ${describe(q, [], answer.text)}.`;
  if (answer.text && answer.ids.length === 0) return `You said ${describe(q, [], answer.text)}. I’ll work from that.`;
  return `You chose ${describe(q, answer.ids, answer.text)}${same ? " (my recommendation)" : ""}.`;
}

/** The look to use. `override` (a prop) wins over the question's own `look`, and both give way when they can't work. */
export function lookOf(q: ForkQuestion, override?: ForkLook | "auto"): ForkLook {
  const kind = typeOf(q);
  if (kind === "text") return "text";
  if (kind === "many") return "list";
  const opts = optionsOf(q);
  const hasPick = recommendedIds(q).length > 0;
  const wanted = override && override !== "auto" ? override : q.look;
  if (wanted === "sentence" && hasPick) return "sentence";
  if (wanted === "chips" || wanted === "list") return wanted;
  if (hasPick && isText(q.suggest) && q.suggest.trim()) return "sentence";
  return opts.some((o) => o.effect || o.detail) ? "list" : "chips";
}

/** The sentence the agent says for a recommendation, and the label inside it to underline. */
export function sentenceOf(q: ForkQuestion): { text: string; label: string } {
  const label = optionsOf(q).find((o) => o.id === recommendedIds(q)[0])?.label ?? "";
  return { text: isText(q.suggest) && q.suggest.trim() ? q.suggest : q.question, label };
}

/** Text split around the first mention of `label`, so it can be underlined. */
export function splitAround(text: string, label: string): [string, string, string] {
  const at = label ? text.toLowerCase().indexOf(label.toLowerCase()) : -1;
  return at < 0 ? [text, "", ""] : [text.slice(0, at), text.slice(at, at + label.length), text.slice(at + label.length)];
}

/** Label of the "yes" button on a sentence. */
export function yesLabel(q: ForkQuestion): string {
  if (isText(q.cta) && q.cta.trim()) return q.cta;
  const { label } = sentenceOf(q);
  return label ? `Yes, ${label}` : "Yes";
}

/** The answer as the person would say it: "Food and Beaches", or what they typed, as typed. */
export function said(q: ForkQuestion, answer?: ForkAnswer): string {
  if (!answer) return "Skip";
  const byId = new Map(optionsOf(q).map((o) => [o.id, o.label]));
  const parts = answer.ids.map((id) => byId.get(id)).filter((x): x is string => Boolean(x));
  if (answer.text?.trim()) parts.push(answer.text.trim());
  return list(parts) || "Skip";
}
