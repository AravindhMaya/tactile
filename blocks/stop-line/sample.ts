import type { CheckItem, PlanStep } from "./types";

/** One made-up job, told from the request to the last line. */
export interface Job {
  ask: string;
  steps: (PlanStep & { ms: number; count?: number; unit: string })[];
  items: CheckItem[];
  /** What the agent says while it works, when it stops, and once it is done. */
  say: { start: string; stopped: string; done: (kept: CheckItem[], out: CheckItem[]) => string };
}

const names = (items: CheckItem[]) => items.map((i) => i.label).join(", ");
const dollars = (items: CheckItem[]) => items.reduce((sum, i) => sum + Number(i.meta?.replace(/\D/g, "") ?? 0), 0).toLocaleString("en-US");

const invoices: Job = {
  ask: "Chase the overdue invoices for me",
  steps: [
    { id: "find", label: "Find overdue invoices", check: "You check the invoices", ms: 2000, count: 212, unit: "found" },
    { id: "who", label: "Find who to contact", ms: 1400, unit: "contacts" },
    { id: "write", label: "Write the reminders", check: "You check the drafts", ms: 2000, unit: "drafts" },
    { id: "send", label: "Send the emails", undoable: false, verb: "Send", ms: 1700, unit: "sent" },
    { id: "log", label: "Update the ledger", ms: 1200, unit: "noted" },
  ],
  items: [
    { id: "harlow", label: "Harlow & Co", meta: "$6,400", why: "Asked to pay on January 15" },
    { id: "northgate", label: "Northgate Foods", meta: "$5,900", why: "Two contacts, I chose Priya" },
    { id: "juniper", label: "Juniper Cafe", meta: "$870", why: "Already reminded last week" },
    { id: "rowan", label: "Rowan Logistics", meta: "$5,120" },
    { id: "fenwick", label: "Fenwick Law", meta: "$4,860" },
    { id: "larkfield", label: "Larkfield School", meta: "$4,500" },
    { id: "alder", label: "Alder Homes", meta: "$4,275" },
    { id: "osprey", label: "Osprey Travel", meta: "$3,425" },
    { id: "brightwater", label: "Brightwater Dental", meta: "$3,150" },
    { id: "kestrel", label: "Kestrel Print", meta: "$2,480" },
    { id: "tidewater", label: "Tidewater Gym", meta: "$2,215" },
    { id: "pinecrest", label: "Pinecrest Vets", meta: "$1,980" },
    { id: "marlow", label: "Marlow Studio", meta: "$1,640" },
    { id: "cobalt", label: "Cobalt Bikes", meta: "$1,395" },
  ],
  say: {
    start: "I’ll stop before I send anything.",
    stopped: "Three of these look unusual.",
    done: (kept, out) => `Sent ${kept.length} reminders for $${dollars(kept)}.${out.length ? ` Left out ${names(out)}.` : ""}`,
  },
};

const visits: Job = {
  ask: "Storm tomorrow. Move my site visits",
  steps: [
    { id: "find", label: "Find tomorrow’s visits", check: "You check the visits", ms: 1400, unit: "visits" },
    { id: "times", label: "Find new times", check: "You check the times", ms: 2000, unit: "times" },
    { id: "text", label: "Text the customers", undoable: false, verb: "Text", ms: 1500, unit: "texted" },
    { id: "calendar", label: "Move the calendar", ms: 1100, unit: "moved" },
  ],
  items: [
    { id: "okafor", label: "Okafor", meta: "Fri 8:00", why: "She can only do afternoons" },
    { id: "lee", label: "Lee Dental", meta: "Mon 9:00", why: "No free time this week" },
    { id: "brandt", label: "Brandt", meta: "Fri 10:00" },
    { id: "silva", label: "Silva", meta: "Fri 11:30" },
    { id: "hart", label: "Hart Bakery", meta: "Fri 13:00" },
    { id: "novak", label: "Novak", meta: "Fri 15:00" },
  ],
  say: {
    start: "I’ll stop before I text anyone.",
    stopped: "Two of these need a look.",
    done: (kept, out) => `Texted ${kept.length} customers.${out.length ? ` Not moved: ${names(out)}.` : ""}`,
  },
};

export const JOBS = { invoices, visits };
export type JobName = keyof typeof JOBS;
export const toJob = (name: unknown): Job => JOBS[name as JobName] ?? invoices;
