import type { ConnectedApp, Sentence } from "./types.ts";

/** An example answer. Icons are letters so the demo loads nothing from the web. */
const ISSUER = { title: "What to do if a refund is missing", url: "https://support.issuer.example/missing", siteName: "Issuer", date: "Updated Oct 2026", passage: "If nothing shows after the window, your card issuer may be holding the credit.", match: "your card issuer may be holding the credit", icon: null };

export const SAMPLE: Sentence[] = [
  {
    text: "Your refund of $48.20 was issued on Dec 3 and sent back to the card you paid with, so there is nothing you need to do on your side right now.",
    sources: [
      { title: "Order 4821: refund record", url: "https://orders.shop.example/4821", siteName: "Orders", date: "Dec 3", passage: "Refund of $48.20 was issued on Dec 3 to the original payment method.", match: "issued on Dec 3", icon: null, origin: "you", read: "Order 4821: refund status and date" },
      { title: "Your refund is on its way", url: "https://mail.example/msg/18c2", siteName: "Gmail", date: "Dec 3", passage: "We issued your refund of $48.20 to the card you paid with.", match: "issued your refund of $48.20", icon: null, origin: "you", read: "1 email: Your refund is on its way" },
    ],
  },
  {
    text: "Refunds to cards usually take 3 to 5 business days to show up, though the exact time depends on your bank and how it posts incoming credits.",
    sources: [
      { title: "Refund timing for card payments", url: "https://help.shop.example/refunds", siteName: "Help", date: "Updated Nov 2026", passage: "Refunds to cards usually take 3 to 5 business days to appear.", match: "usually take 3 to 5 business days", icon: null },
      { title: "How banks post refunds", url: "https://bank.example/refunds", siteName: "Bank", date: "Updated Sep 2026", passage: "Most banks post card credits within 3 to 5 business days of the merchant's request.", match: "within 3 to 5 business days", icon: null },
    ],
  },
  { text: "Counting five business days from the day it was issued, the latest it should arrive is Dec 8.", calculated: "Dec 3 plus 5 business days is Dec 8.", break: true },
  {
    text: "If it still has not appeared by tonight, your card issuer may be holding the credit while it clears, and a short call to them usually sorts it out within a day.",
    sources: [ISSUER],
  },
  { text: "Have your order number and the refund date ready when you call, because it makes the lookup much quicker.", sources: [ISSUER], break: true },
  { text: "Some banks post refunds overnight, while others batch them on weekdays only, so a weekend in between can add a day or two." },
];

export const PHRASES = ["Reading your order", "Checking the refund"];

/** Apps for the demo: two were read, one is connected but not needed, one is missing. */
export const APPS: ConnectedApp[] = [
  { name: "Shop orders", state: "used", note: "Read order 4821" },
  { name: "Gmail", state: "used", note: "Read 1 email" },
  { name: "Calendar", state: "idle" },
  { name: "Card issuer", state: "off", note: "Needed to check if the credit is held" },
];
