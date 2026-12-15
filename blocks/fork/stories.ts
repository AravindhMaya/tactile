import type { ForkAnswer, ForkQuestion } from "./types.ts";

/** What the demo picks on a step. `skip` skips it. */
export interface DemoPick {
  ids?: string[];
  text?: string;
  skip?: boolean;
}

/** One conversation: a request, the questions the agent asks, and how it ends. */
export interface ForkStory {
  id: StoryId;
  request: string;
  steps: ForkQuestion[];
  closing: string;
  /** What the home-page loop picks on each step. */
  demo: DemoPick[];
}

export type StoryId = "trip" | "dinner" | "email" | "summary";

const o = (id: string, label: string, effect?: string) => ({ id, label, effect });

export const STORIES: Record<StoryId, ForkStory> = {
  trip: {
    id: "trip",
    request: "Plan a weekend away for my birthday",
    steps: [
      {
        question: "Where should I look?",
        suggest: "I’d go to Lisbon. It’s a direct flight of 3 hours, with good food and beaches. Sound right?",
        options: [o("lisbon", "Lisbon"), o("porto", "Porto"), o("barcelona", "Barcelona")],
        recommended: "lisbon",
        more: "Show other places",
      },
      { question: "Who’s coming?", options: [o("solo", "Just me"), o("two", "Two of us"), o("group", "A group")], recommended: "two" },
      {
        question: "What do you want to do there?",
        multiple: true,
        options: [o("food", "Food"), o("beaches", "Beaches"), o("museums", "Museums"), o("nightlife", "Nightlife")],
        recommended: ["food", "beaches"],
      },
      { question: "Anything I should know before I plan it?", type: "text", placeholder: "Budget, dates, things to avoid" },
    ],
    closing: "Got it. I’ll build the plan from your answers and send you a draft. Nothing is booked.",
    demo: [{ ids: ["lisbon"] }, { ids: ["two"] }, { ids: ["food", "beaches"] }, { text: "Under $1,500, leaving Friday" }],
  },
  dinner: {
    id: "dinner",
    request: "Cook dinner for Friday night",
    steps: [
      {
        question: "How much effort do you want to put in?",
        options: [o("quick", "Quick, 30 minutes", "One pan, few dishes to wash."), o("proper", "A proper meal, 90 minutes", "Starter, main and dessert."), o("barely", "Hardly any, 15 minutes", "Assembly only, no cooking.")],
        recommended: "quick",
      },
      { question: "How many people?", options: [o("two", "Two"), o("four", "Four"), o("six", "Six or more")], recommended: "two" },
      {
        question: "Which dish?",
        suggest: "I’d make a mushroom risotto. It’s one pan, about 30 minutes, and easy to make vegetarian. Sound good?",
        options: [o("risotto", "Mushroom risotto"), o("pasta", "Lemon pasta"), o("curry", "Chickpea curry")],
        recommended: "risotto",
        cta: "Yes, risotto",
        more: "Show other dishes",
      },
      { question: "Anything you can’t eat?", type: "text", placeholder: "Allergies, dislikes" },
    ],
    closing: "Got it. I’ll put together the recipe, shopping list and steps from your answers.",
    demo: [{ ids: ["quick"] }, { ids: ["four"] }, { ids: ["risotto"] }, { text: "No nuts" }],
  },
  email: {
    id: "email",
    request: "Reply to my landlord about the broken heater",
    steps: [
      { question: "What tone should I use?", options: [o("polite", "Polite"), o("firm", "Firm"), o("short", "Short and direct")], recommended: "polite" },
      {
        question: "What do you want from him?",
        multiple: true,
        options: [o("fix", "Fix it this week"), o("date", "A date for the repair"), o("rent", "Rent reduced until it’s fixed")],
        recommended: ["fix", "date"],
      },
      {
        question: "Your reply is ready. What should I do with it?",
        suggest: "Your reply to Dana is ready. I’d leave it as a draft so you can read it first. Sound good?",
        options: [o("draft", "Draft", "Saved in your Gmail drafts. Nothing is sent."), o("send", "Send now", "Sends from your Gmail. Can’t be undone.")],
        recommended: "draft",
        cta: "Yes, save the draft",
        more: "Send it now instead",
        undoable: false,
      },
    ],
    closing: "Done. It’s in your Gmail. Tell me if you want any changes.",
    demo: [{ ids: ["firm"] }, { ids: ["fix", "date"] }, { ids: ["draft"] }],
  },
  summary: {
    id: "summary",
    request: "Summarize this report for my team",
    steps: [
      { question: "How long should it be?", options: [o("one", "One paragraph"), o("half", "Half a page"), o("full", "A full page")], recommended: "half" },
      {
        question: "What matters most to them?",
        multiple: true,
        options: [o("numbers", "Key numbers"), o("risks", "Risks"), o("decisions", "Decisions needed"), o("next", "Next steps")],
        recommended: ["decisions", "next"],
      },
      {
        question: "Who is it for?",
        suggest: "I’d write it for your leadership team, in plain language and without jargon. Sound right?",
        options: [o("leads", "Leadership team"), o("eng", "Engineers"), o("customers", "Customers")],
        recommended: "leads",
        cta: "Yes, leadership",
        more: "Show other audiences",
      },
      { question: "Anything to leave out?", type: "text", placeholder: "Names, figures, topics" },
    ],
    closing: "Got it. I’ll write the summary from your answers and send it here.",
    demo: [{ ids: ["half"] }, { ids: ["decisions", "risks"] }, { ids: ["leads"] }, { text: "Salary figures" }],
  },
};

export const STORY_IDS = Object.keys(STORIES) as StoryId[];

export type { ForkAnswer };
