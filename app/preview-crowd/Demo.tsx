"use client";

// Temporary page for reviewing the crowd layout. Remove before merging.
import { useState } from "react";
import Handoff from "@/blocks/handoff/Handoff";
import type { Helper } from "@/blocks/handoff/types";

const START: Helper[] = [
  { id: "pm", name: "PM", status: "done", result: "Scope written", report: "Three flows in scope: pay, refund, receipt." },
  { id: "eng", name: "Engineer", status: "needs-you", question: { text: "Which payment provider?", options: ["Stripe", "Adyen"] } },
  { id: "ux", name: "UX writer", status: "failed", detail: "The style guide would not load." },
  { id: "design", name: "Designer", status: "done", result: "Screens ready", report: "Two layouts for checkout." },
  { id: "qa", name: "QA", status: "working", detail: "Writing test cases", progress: 0.4 },
  { id: "legal", name: "Legal", status: "waiting", detail: "Waiting for scope" },
  { id: "data", name: "Data", status: "done", result: "Numbers pulled", report: "Most drop-off is at the card step." },
];

export default function Demo() {
  const [helpers, setHelpers] = useState(START);
  const [round, setRound] = useState(0);
  const set = (id: string, next: Partial<Helper>) => setHelpers((all) => all.map((h) => (h.id === id ? { ...h, ...next } : h)));
  return (
    <div style={{ maxWidth: 420, margin: "0 auto", padding: 16 }}>
      <Handoff
        key={round}
        title="Add checkout to the app"
        helpers={helpers}
        onAnswer={(id: string, answer: string) => set(id, { status: "done", question: undefined, result: `Using ${answer}`, report: `Set up with ${answer}.` })}
        onSkip={(id: string) => set(id, { status: "working", question: undefined, detail: "Carrying on" })}
        onRetry={(id: string) => set(id, { status: "working", detail: "Trying again", progress: 0.3 })}
        onStop={(id: string) => set(id, { status: "stopped", detail: "Left out" })}
      />
      <button className="text-tactile-muted" style={{ display: "block", margin: "20px auto", fontSize: 13, textDecoration: "underline" }} onClick={() => { setHelpers(START); setRound(round + 1); }}>
        Start again
      </button>
    </div>
  );
}
