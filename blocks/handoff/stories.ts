import type { Script } from "./sim.ts";

export interface Story {
  id: "team" | "trip";
  title: string;
  helpers: Script[];
  extra: Script;
}

export const STORIES: Record<Story["id"], Story> = {
  team: {
    id: "team",
    title: "Plan the new checkout flow",
    helpers: [
      { id: "pm", name: "PM", task: "Write the scope and success measures", seconds: 4, steps: ["Reading feedback", "Writing scope"], result: "Scope ready" },
      { id: "eng", name: "Engineer", task: "Plan the build and the payment setup", seconds: 9, steps: ["Reading the code", "Planning the API", "Sizing the work"], result: "2-week plan", ask: { at: 0.45, text: "Which payment provider should I plan for?", options: ["Stripe", "Adyen"] } },
      { id: "ux", name: "UX writer", task: "Draft the button labels and error messages", seconds: 6, waitsFor: "pm", steps: ["Reading the scope", "Drafting labels"], result: "14 strings", fail: { at: 0.5, why: "The style guide would not load." } },
    ],
    extra: { id: "design", name: "Designer", task: "Sketch the three checkout screens", seconds: 7, steps: ["Reading the scope", "Sketching screens"], result: "3 screens" },
  },
  trip: {
    id: "trip",
    title: "Plan a team offsite in Lisbon",
    helpers: [
      { id: "flights", name: "Flights", task: "Find flights for six people", seconds: 5, steps: ["Comparing routes", "Checking bags"], result: "$2,140" },
      { id: "venue", name: "Venue", task: "Book a room for two days", seconds: 8, steps: ["Searching venues", "Checking dates"], result: "Alfama loft", ask: { at: 0.4, text: "Should the offsite be in June or May?", options: ["June", "May"] } },
      { id: "budget", name: "Budget", task: "Keep it under $6,000", seconds: 7, steps: ["Adding costs", "Checking the limit"], result: "Fits", fail: { at: 0.6, why: "The expense sheet did not respond." } },
    ],
    extra: { id: "food", name: "Dinners", task: "Pick two team dinners", seconds: 6, steps: ["Reading menus", "Checking seats"], result: "2 held" },
  },
};
