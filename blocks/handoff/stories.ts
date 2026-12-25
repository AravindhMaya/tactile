import type { Script } from "./sim.ts";

export interface Story {
  id: "team" | "trip";
  title: string;
  helpers: Script[];
  /** Who else can be brought in. */
  extras: Script[];
}

export const STORIES: Record<Story["id"], Story> = {
  team: {
    id: "team",
    title: "Plan the new checkout flow",
    helpers: [
      { id: "pm", name: "PM", task: "Write the scope and success measures", seconds: 4, steps: ["Reading feedback", "Writing scope"], result: "Scope ready", report: "Guest checkout in 3 steps. Success means fewer people dropping off at payment." },
      { id: "eng", name: "Engineer", task: "Plan the build and the payment setup", seconds: 9, steps: ["Reading the code", "Planning the API", "Sizing the work"], result: "2-week plan", report: "Week 1 covers payments, week 2 covers errors and testing.", ask: { at: 0.45, text: "Which payment provider should I plan for?", options: ["Stripe", "Adyen"] } },
      { id: "ux", name: "UX writer", task: "Draft the button labels and error messages", seconds: 6, waitsFor: "pm", handover: "scope", steps: ["Reading the scope", "Drafting labels"], result: "14 strings", report: "Button labels and error messages, such as “Pay now” and “Card was declined”.", fail: { at: 0.5, why: "The style guide would not load." } },
    ],
    extras: [
      { id: "design", name: "Designer", task: "Sketch the three checkout screens", seconds: 7, steps: ["Reading the scope", "Sketching screens"], result: "3 screens", report: "Cart, payment and receipt, sketched for phone first." },
      { id: "qa", name: "QA", task: "List the edge cases to test", seconds: 7, waitsFor: "eng", handover: "plan", steps: ["Reading the plan", "Writing cases"], result: "22 cases", report: "Declined cards, double taps and lost connections are covered." },
      { id: "data", name: "Analyst", task: "Find where people drop off today", seconds: 6, steps: ["Pulling the funnel", "Comparing steps"], result: "Step 2 leaks", report: "Most people leave at the card step." },
      { id: "legal", name: "Legal", task: "Check the payment wording", seconds: 6, steps: ["Reading the terms", "Marking changes"], result: "2 changes", report: "Say when the card is charged, and link the refund terms." },
    ],
  },
  trip: {
    id: "trip",
    title: "Plan a team offsite in Lisbon",
    helpers: [
      { id: "flights", name: "Flights", task: "Find flights for six people", seconds: 5, steps: ["Comparing routes", "Checking bags"], result: "$2,140", report: "Six round trips, one checked bag each. Fares hold until Friday." },
      { id: "venue", name: "Venue", task: "Book a room for two days", seconds: 8, steps: ["Searching venues", "Checking dates"], result: "Alfama loft", report: "A loft in Alfama for two days, with a projector and lunch nearby.", ask: { at: 0.4, text: "Should the offsite be in June or May?", options: ["June", "May"] } },
      { id: "budget", name: "Budget", task: "Keep it under $6,000", seconds: 7, steps: ["Adding costs", "Checking the limit"], result: "Fits", report: "Flights, venue and two dinners come to $5,610, leaving $390.", fail: { at: 0.6, why: "The expense sheet did not respond." } },
    ],
    extras: [
      { id: "food", name: "Dinners", task: "Pick two team dinners", seconds: 6, steps: ["Reading menus", "Checking seats"], result: "2 held", report: "Two tables for six are held until Monday." },
      { id: "visa", name: "Visas", task: "Check who needs a visa", seconds: 5, steps: ["Checking passports", "Reading rules"], result: "None needed", report: "All six passports can enter without a visa." },
      { id: "transfer", name: "Transfers", task: "Plan the airport rides", seconds: 7, steps: ["Checking arrivals", "Comparing rides"], result: "2 vans", report: "Two vans meet the morning and evening flights." },
      { id: "agenda", name: "Agenda", task: "Draft the two days", seconds: 8, steps: ["Listing topics", "Ordering sessions"], result: "Draft ready", report: "Planning on day one, a walk and a long lunch on day two." },
    ],
  },
};
