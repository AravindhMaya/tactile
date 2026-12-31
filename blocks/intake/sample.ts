import type { ItemKind } from "./types";

/** An answer: the point first, then the reason. */
export type Answer = [point: string, reason: string];

export interface Fault {
  /** Which item, counting from 0. */
  at: number;
  name: string;
  why: string;
}

export interface Material {
  file: string;
  ask: string;
  /** The button that puts a fault right. */
  fix: string;
  /** Six items that can't be used. The first one is used when there is a single problem. */
  faults: Fault[];
  /** The answer with only the first one missing, and with nothing missing. */
  without: Answer;
  complete: Answer;
  /** The answer with any others missing, worked out from which ones they are. */
  partly: (missing: number[]) => Answer;
  /** There are pictures of these in /public/intake. */
  pictures: boolean;
}

export const TOTAL = 24;
/** The first item that can't be used, counting from 0. */
export const FAULT = 14;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What each supplier is owed. Its papers are three pages in a row. */
const OWED = [["Alder Print", 3150], ["Brightside", 2480], ["Corvo Tools", 6900], ["Denton Gas", 1120], ["Kestrel", 6660], ["Larkin Foods", 4310], ["Mason Glass", 8700], ["Orrin Clean", 4600]] as const;
/** What each part of the garden is worth, by photo. */
const AREA: Record<number, number> = { 14: 600, 2: 250, 5: 350, 9: 400, 12: 300, 19: 450 };
/** Emails about something other than late delivery, and calls that need a follow-up. */
const NOT_LATE = [17];
const FOLLOW_UP = [14, 5];

/** Five jobs, each with 24 things to go through. All of it is made up. */
export const MATERIALS: Record<ItemKind, Material> = {
  page: {
    file: "December bills.pdf",
    ask: "Which of these can I pay today?",
    fix: "Replace",
    faults: [
      { at: 14, name: "Kestrel delivery note", why: "Page 15 is blurred" },
      { at: 2, name: "Alder Print delivery note", why: "Page 3 is blurred" },
      { at: 9, name: "Denton Gas invoice", why: "Page 10 is blurred" },
      { at: 11, name: "Denton Gas delivery note", why: "Page 12 is blurred" },
      { at: 17, name: "Larkin Foods delivery note", why: "Page 18 is blurred" },
      { at: 21, name: "Orrin Clean invoice", why: "Page 22 is blurred" },
    ],
    without: ["7 of the 8 invoices are ready to pay, $31,260.", "Kestrel is on hold, because I can’t read its delivery note."],
    complete: ["You can pay all 8 today, $37,920.", "For Kestrel, that’s $6,660 of the $7,400. Only 36 of the 40 chairs arrived."],
    partly: (missing) => {
      const held = OWED.filter((_, n) => missing.some((at) => Math.floor(at / 3) === n));
      const ready = OWED.filter((owed) => !held.includes(owed));
      const names = held.map(([name]) => name);
      const who = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are` : `${names[0]} is`;
      return [`${ready.length} of the 8 invoices are ready to pay, ${usd(ready.reduce((sum, [, owed]) => sum + owed, 0))}.`, `${who} on hold, because I can’t read all the papers.`];
    },
    pictures: true,
  },
  photo: {
    file: "Garden job",
    ask: "Can I invoice for this garden?",
    fix: "Retake",
    faults: [
      { at: 14, name: "Lawn by the gate", why: "Photo 15 is too dark" },
      { at: 2, name: "Patio, back step", why: "Photo 3 is too dark" },
      { at: 5, name: "Patio edge", why: "Photo 6 is too dark" },
      { at: 9, name: "Drive entrance", why: "Photo 10 is too dark" },
      { at: 12, name: "Drive by the garage", why: "Photo 13 is too dark" },
      { at: 19, name: "Back lawn", why: "Photo 20 is too dark" },
    ],
    without: ["Almost. The patio and drive are finished.", "I can’t see the lawn by the gate, so I’ve held back $600."],
    complete: ["Yes. Invoice the full $4,850.", "The lawn by the gate has filled in, so nothing is held back."],
    partly: (missing) => {
      const held = missing.reduce((sum, at) => sum + (AREA[at] ?? 0), 0);
      return [`You can invoice ${usd(4850 - held)} of the $4,850.`, `I can’t see ${count(missing.length, "area", "areas")} clearly, so I’ve held back ${usd(held)}.`];
    },
    pictures: true,
  },
  email: {
    file: "Refund requests",
    ask: "Why are people asking for refunds?",
    fix: "Unlock",
    faults: [
      { at: 14, name: "Dana Cole, order 3318", why: "The attachment is locked" },
      { at: 3, name: "Dev Patel, order 3307", why: "The attachment is locked" },
      { at: 6, name: "Gia Romano, order 3310", why: "The attachment is locked" },
      { at: 9, name: "Jon Baker, order 3313", why: "The attachment is locked" },
      { at: 17, name: "Quinn Ray, order 3321", why: "The attachment is locked" },
      { at: 20, name: "Tess Ward, order 3324", why: "The attachment is locked" },
    ],
    without: ["Late delivery, in 14 of 23 emails.", "Dana Cole’s reason is in a locked file, so I haven’t counted hers."],
    complete: ["Late delivery, in 15 of 24 emails.", "Dana Cole’s order was late too, by 6 days."],
    partly: (missing) => [`Late delivery, in ${15 - missing.filter((at) => !NOT_LATE.includes(at)).length} of ${TOTAL - missing.length} emails.`, `I haven’t counted ${count(missing.length, "email", "emails")}, because the reason is in a locked file.`],
    pictures: true,
  },
  row: {
    file: "New leads.csv",
    ask: "Add these to our CRM.",
    fix: "Add email",
    faults: [
      { at: 14, name: "Orrin Clean", why: "Row 15 has no email" },
      { at: 1, name: "Alder Print", why: "Row 2 has no email" },
      { at: 7, name: "Brightside", why: "Row 8 has no email" },
      { at: 10, name: "Denton Gas", why: "Row 11 has no email" },
      { at: 16, name: "Larkin Foods", why: "Row 17 has no email" },
      { at: 22, name: "Mason Glass", why: "Row 23 has no email" },
    ],
    without: ["23 leads are in your CRM.", "Orrin Clean isn’t, because the CRM needs an email address."],
    complete: ["All 24 leads are in your CRM.", "Orrin Clean went to Priya, who covers the north."],
    partly: (missing) => [`${TOTAL - missing.length} leads are in your CRM.`, `${count(missing.length, "lead isn’t", "leads aren’t")}, because the CRM needs an email address.`],
    pictures: false,
  },
  call: {
    file: "Monday sales calls",
    ask: "Who needs a follow-up today?",
    fix: "Upload again",
    faults: [
      { at: 14, name: "Mason Glass", why: "The sound cuts out at 2 min" },
      { at: 5, name: "Larkin Foods", why: "The sound cuts out at 40 sec" },
      { at: 8, name: "Brightside", why: "There is no sound" },
      { at: 11, name: "Corvo Tools", why: "There is no sound" },
      { at: 18, name: "Denton Gas", why: "The sound cuts out at 1 min" },
      { at: 21, name: "Alder Print", why: "There is no sound" },
    ],
    without: ["5 calls need a follow-up.", "I couldn’t hear Mason Glass, so that call isn’t counted."],
    complete: ["6 calls need a follow-up.", "Start with Mason Glass, who wants a price by 4 pm."],
    partly: (missing) => [`${6 - missing.filter((at) => FOLLOW_UP.includes(at)).length} calls need a follow-up.`, `I couldn’t hear ${count(missing.length, "call, so it isn’t", "calls, so they aren’t")} counted.`],
    pictures: false,
  },
};
