/* ───────────────────────── types ───────────────────────── */

export type RewindMode = "messages" | "checkpoints" | "both";

/** A turning point in the chat. Hover it on the timeline to read the summary. */
export interface RewindCheckpoint {
  label: string;
  summary?: string;
  /** Optional: what sort of turning point this is. Not drawn differently. */
  kind?: "decision" | "change";
}

export interface RewindMessage {
  role: "user" | "assistant";
  text: string;
  /** Shown above the ruler with a key moment, e.g. "3:40". */
  time?: string;
  /** Your own short preview. Otherwise the first few words of `text` are used. */
  preview?: string;
  /** Mark this message as a checkpoint. You can set these by hand, by rule, or from a model. */
  checkpoint?: RewindCheckpoint;
}

/** Scrub keeps the whole chat on the ruler. Trim resizes the ruler to what you kept. */
export type RewindRuler = "scrub" | "trim";

export interface RewindProps {
  /** The conversation. Omit it to see a sample trip-planning chat. */
  messages?: ReadonlyArray<RewindMessage>;
  /** What the ruler shows: every message, only key moments, or both. */
  mode?: RewindMode;
  /** Colour scheme. Omit to inherit Tactile's `data-theme` from a parent. */
  fill?: "light" | "dark";
  /** How the ruler behaves when you let go. */
  ruler?: RewindRuler;
  /** Pull the handle gently onto nearby checkpoints. Checkpoints mode always snaps. */
  magnet?: boolean;
  /** How softly the handle follows your finger, 0–100. 0 is instant. */
  glide?: number;
  /** Show the reply box with the rewind button under it. Defaults to on, except in compact mode. */
  composer?: boolean;
  /** Show the view and ruler switches under the card. Off in compact mode. */
  showViews?: boolean;
  /** Name tooltips on Undo and Reset. Never shown in compact mode. */
  tooltips?: boolean;
  /** Show a line of help and start with the ruler open, for first-time readers. */
  showHint?: boolean;
  /** Start with the ruler open. Defaults to off; on where there is no reply box to switch it on from. */
  defaultOpen?: boolean;
  /** Demo loop: rewind, show the ghost branch, jump back. Stops on first touch. Defaults to on in compact mode. */
  autoplay?: boolean;
  /** Be the whole chat screen: fill the parent's height, with no card around it and no switches. */
  screen?: boolean;
  /** Shorter chat, for tiles and small panels. */
  compact?: boolean;
  /** A one-tap new direction offered right after a rewind. */
  suggestion?: string;
  /** Called for each new message you send. Return the assistant's reply, or leave a canned one. */
  reply?: (text: string, path: ReadonlyArray<RewindMessage>) => string;
  /** After a rewind lands: the message you are now on, and how many messages were set aside. */
  onRewind?: (to: number, ghosted: number) => void;
  /** After Undo or Reset: the message you landed on. */
  onJump?: (to: number) => void;
  className?: string;
}

/* ───────────────────────── sample chat ───────────────────────── */

const cp = (label: string, summary: string, kind: "decision" | "change" = "decision"): RewindCheckpoint => ({ label, summary, kind });

const PAIRS: [string, string][] = [
  ["Help me plan a 5-day trip in May.", "Happy to. Do you want food, culture or nature as the main theme?"],
  ["Food first, then culture.", "Great. Southern Europe has the best value in May. Want me to compare a few cities?"],
  ["Sure, compare Lisbon and Porto.", "Lisbon: pastel de nata, Alfama, easy day trips. Porto: wine cellars, river walks."],
  ["Lisbon sounds right. What is day one?", "Day 1: Alfama walk, lunch at a tasca, Fado dinner."],
  ["And day two?", "Day 2: Belém, the tram to Estrela, sunset at a miradouro."],
  ["Add a budget please.", "About $1,450 total with flights from the US."],
  ["Which neighborhood should I stay in?", "Baixa for transit, Príncipe Real for cafés and quiet."],
  ["Go with Príncipe Real.", "Good pick. Look for places near Jardim do Príncipe Real."],
  ["How do I get from the airport?", "Metro red line to Saldanha then green, or a 20-minute taxi for about €18."],
  ["What about day three?", "Day 3: day trip to Sintra, starting early to beat the tour buses."],
  ["Which palaces should I pick?", "Pena Palace and Quinta da Regaleira cover the best of it."],
  ["Day four ideas?", "Day 4: LX Factory, a food market and a sunset sail on the Tagus."],
  ["Any good food tours?", "A pastry and petiscos walking tour runs about €60 for 3 hours."],
  ["What about day five?", "Day 5: slow morning, last pastel de nata, then the airport."],
  ["What should I pack?", "Light layers, comfortable shoes for cobblestones and a small rain jacket."],
  ["What is a good Fado venue?", "Smaller casas in Alfama feel more authentic than big dinner shows."],
  ["Can I add a beach?", "Cascais or Carcavelos are a 40-minute train ride away."],
  ["Swap day four for the beach.", "Done. Day 4 becomes Cascais with a seafood lunch."],
  ["Is the budget still right?", "Add about €40 for Cascais. The total is near $1,500."],
  ["Can you summarize the plan?", "Five days: Alfama, Belém, Sintra, Cascais, and a slow last morning."],
];

/** Checkpoints of the sample chat, by message number. */
const DEMO_CP: Record<number, RewindCheckpoint> = {
  4: cp("Theme: food + culture", "You chose food first, then culture as the trip theme."),
  7: cp("Lisbon chosen", "Compared Lisbon and Porto, then went with Lisbon.", "change"),
  12: cp("First budget", "Day one and two planned; budget set near $1,450."),
  16: cp("Stay: Príncipe Real", "Picked Príncipe Real as the neighborhood to stay in."),
  20: cp("Day trip: Sintra", "Day three became a Sintra day trip with two palaces."),
  24: cp("Day 4 planned", "LX Factory, a food market and a sunset sail."),
  36: cp("Beach swap", "Replaced day four with a Cascais beach day.", "change"),
  38: cp("Budget updated", "Total now near $1,500 with the beach day."),
  40: cp("Plan summarized", "Five days: Alfama, Belém, Sintra, Cascais, a slow last morning."),
};

const clock = (i: number) => `${3 + Math.floor((10 + i * 1.6) / 60)}:${String(Math.floor(10 + i * 1.6) % 60).padStart(2, "0")}`;

/** The sample chat: a trip plan with nine checkpoints. Export it to start from. */
export const DEMO_MESSAGES: RewindMessage[] = PAIRS.flatMap(([u, a]) => [
  { role: "user" as const, text: u },
  { role: "assistant" as const, text: a },
]).map((m, i) => (({ ...m, time: clock(i), ...(DEMO_CP[i + 1] ? { checkpoint: DEMO_CP[i + 1] } : null) })));

export const COMPACT_MESSAGES = DEMO_MESSAGES.slice(0, 16);
