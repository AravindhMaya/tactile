import type { ApprovalRequest, Scope, ScopeStyle } from "./types.ts";

/** Risky actions are only ever allowed one time. */
export function scopesFor(request: ApprovalRequest): Scope[] {
  if (request.onceOnly || request.risk === "high" || request.content?.kind === "list") return ["once"];
  return request.covers ? ["once", "task", "always"] : ["once", "task"];
}

/** A scope picked earlier may not be allowed for this request. */
export function safeScope(request: ApprovalRequest, scope: Scope): Scope {
  return scopesFor(request).includes(scope) ? scope : "once";
}

export function startingTicks(request: ApprovalRequest): string[] {
  return request.content?.kind === "list" ? request.content.items.filter((i) => !i.flag).map((i) => i.id) : [];
}

export const SCOPE_SHORT: Record<Scope, string> = { once: "Once", task: "This task", always: "Always" };

export function scopeLong(scope: Scope, covers?: string): string {
  if (scope === "once") return "Allow once";
  if (scope === "task") return "Allow for this task";
  return `Always allow ${covers ?? "this"}`;
}

export function actionLabel(request: ApprovalRequest, scope: Scope, style: ScopeStyle, ticked: number): string {
  if (request.content?.kind === "list") return `${request.risk === "high" ? "Hold to " + request.verb.toLowerCase() : request.verb} ${ticked}`;
  if (request.risk === "high") return `Hold to ${request.verb.toLowerCase()}`;
  if (scopesFor(request).length < 2) return request.verb;
  if (style === "button") return "Allow once";
  if (style === "switch") return "Allow";
  return { once: "Allow once", task: "Allow for task", always: "Always allow" }[scope];
}

export function receipt(request: ApprovalRequest, scope: Scope): string {
  if (scope === "always") return `Always allowing ${request.covers ?? "this"}`;
  if (scope === "task") return "Allowed for this task";
  return "Allowed once";
}
