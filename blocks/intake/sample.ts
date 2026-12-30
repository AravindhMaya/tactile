import type { ItemKind } from "./types";

/** An answer: the point first, then the reason. */
export type Answer = [point: string, reason: string];

export interface Material {
  file: string;
  ask: string;
  /** What is wrong with item 15. */
  fault: { name: string; why: string; fix: string };
  /** The answer without it, and with it. */
  without: Answer;
  complete: Answer;
  /** There are pictures of these in /public/intake. */
  pictures: boolean;
}

export const TOTAL = 24;
/** The item that can't be used, counting from 0. */
export const FAULT = 14;

/** Five jobs, each with 24 things to go through. All of it is made up. */
export const MATERIALS: Record<ItemKind, Material> = {
  page: {
    file: "December bills.pdf",
    ask: "Which of these can I pay today?",
    fault: { name: "Kestrel delivery note", why: "Page 15 is blurred", fix: "Replace" },
    without: ["7 of the 8 invoices are ready to pay, $31,260.", "Kestrel is on hold, because I can’t read its delivery note."],
    complete: ["You can pay all 8 today, $37,920.", "For Kestrel, that’s $6,660 of the $7,400. Only 36 of the 40 chairs arrived."],
    pictures: true,
  },
  photo: {
    file: "Garden job",
    ask: "Can I invoice for this garden?",
    fault: { name: "Lawn by the gate", why: "Photo 15 is too dark", fix: "Retake" },
    without: ["Almost. The patio and drive are finished.", "I can’t see the lawn by the gate, so I’ve held back $600."],
    complete: ["Yes. Invoice the full $4,850.", "The lawn by the gate has filled in, so nothing is held back."],
    pictures: true,
  },
  email: {
    file: "Refund requests",
    ask: "Why are people asking for refunds?",
    fault: { name: "Dana Cole, order 3318", why: "The attachment is locked", fix: "Unlock" },
    without: ["Late delivery, in 14 of 23 emails.", "Dana Cole’s reason is in a locked file, so I haven’t counted hers."],
    complete: ["Late delivery, in 15 of 24 emails.", "Dana Cole’s order was late too, by 6 days."],
    pictures: true,
  },
  row: {
    file: "New leads.csv",
    ask: "Add these to our CRM.",
    fault: { name: "Orrin Clean", why: "Row 15 has no email", fix: "Add email" },
    without: ["23 leads are in your CRM.", "Orrin Clean is waiting, because the CRM needs an email address."],
    complete: ["All 24 leads are in your CRM.", "Orrin Clean went to Priya, who covers the north."],
    pictures: false,
  },
  call: {
    file: "Monday sales calls",
    ask: "Who needs a follow-up today?",
    fault: { name: "Mason Glass", why: "The sound cuts out at 2 min", fix: "Upload again" },
    without: ["5 calls need a follow-up.", "I couldn’t hear Mason Glass, so that call isn’t counted."],
    complete: ["6 calls need a follow-up.", "Start with Mason Glass, who wants a price by 4 pm."],
    pictures: false,
  },
};
