import type { ForkQuestion } from "./types.ts";

export type SampleId = "time" | "people" | "title";

/** Three questions from one request: "Set up a call with Sam this week." */
export const SAMPLES: Record<SampleId, ForkQuestion> = {
  time: {
    question: "Which time works for the call?",
    why: "Asking because this sends Sam an invite.",
    options: [
      { id: "tue", label: "Tuesday, 10:00", effect: "Sends Sam an invite. Cancel any time." },
      { id: "wed", label: "Wednesday, 14:00", effect: "Sends Sam an invite. Cancel any time." },
      { id: "thu", label: "Thursday, 9:30", effect: "Sends Sam an invite. Cancel any time." },
    ],
    recommended: "tue",
    cta: "Send invite",
    result: "Invite sent to Sam. You can cancel it any time.",
    placeholder: "Another time? Type it here",
  },
  people: {
    question: "Who else should I invite?",
    why: "Asking because everyone you pick gets the invite.",
    options: [
      { id: "priya", label: "Priya Shah", detail: "Design" },
      { id: "marco", label: "Marco Rossi", detail: "Engineering" },
      { id: "lena", label: "Lena Park", detail: "Product" },
    ],
    recommended: ["priya", "lena"],
    cta: "Invite them",
    result: "They’ll see it on their calendar once Sam accepts.",
    placeholder: "Someone else? Type a name",
  },
  title: {
    question: "What should I call the meeting?",
    why: "Asking because the title shows on everyone’s calendar.",
    suggestion: "Roadmap check-in with Sam",
    placeholder: "Meeting title",
    cta: "Save title",
    result: "You can rename it later.",
  },
};

export const SAMPLE_IDS = Object.keys(SAMPLES) as SampleId[];
