import type { ApprovalRequest } from "./types.ts";

export const SAMPLES = {
  code: {
    icon: "code", title: "Run tests", meta: "npm test", verb: "Run", risk: "low", covers: "npm test",
    content: { kind: "code", lines: ["$ npm test -- billing", "24 tests in src/billing"] },
  },
  finance: {
    icon: "money", title: "Pay Northwind $8,200", meta: "Due Friday", verb: "Pay", risk: "high",
    content: { kind: "rows", rows: [["Hosting", "$7,400.00"], ["Support", "$800.00"], ["Total", "$8,200.00"]] },
  },
  banking: {
    icon: "bank", title: "Transfer $25,000", meta: "New recipient", verb: "Send", risk: "high",
    warning: "First transfer to this account.",
    content: { kind: "move", from: ["From", "Savings ·· 8830"], to: ["To", "R. Okafor ·· 1175"] },
  },
  chat: {
    icon: "mail", title: "Reply to Maya", meta: "Refund request", verb: "Send", risk: "low", covers: "replies to Maya",
    content: { kind: "message", text: "Hi Maya, I’ve refunded $48 to your card. It should arrive in 5 to 7 days." },
  },
  robot: {
    icon: "robot", title: "Move pallet to Bay 4", meta: "Robot 07", verb: "Start", risk: "high",
    content: { kind: "route", start: "Rack B", stop: "People in aisle 2", end: "Bay 4" },
  },
  team: {
    icon: "users", title: "Remove inactive users", meta: "Acme workspace", verb: "Remove", risk: "high",
    content: {
      kind: "list",
      items: [
        { id: "dana", label: "Dana Ruiz", detail: "Inactive 94 days" },
        { id: "theo", label: "Theo Park", detail: "Inactive 120 days" },
        { id: "priya", label: "Priya Shah", flag: "Only owner of 4 projects" },
      ],
    },
  },
} satisfies Record<string, ApprovalRequest>;

export type SampleId = keyof typeof SAMPLES;

export const SAMPLE_TABS: { id: SampleId; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "finance", label: "Finance" },
  { id: "banking", label: "Banking" },
  { id: "chat", label: "Chat" },
  { id: "robot", label: "Robot" },
  { id: "team", label: "Team" },
];
