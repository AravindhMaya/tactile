"use client";

// Each block fed the messy data real apps send. Driven by e2e/stress.spec.ts.
import { Component, useEffect, useState, type ReactNode } from "react";
import Rewind from "@/blocks/rewind/Rewind";
import Run from "@/blocks/ai-running-status/AiRunningStatus";
import Bar from "@/blocks/approval-bar/ApprovalBar";
import Tick from "@/blocks/tick/Tick";
import Glyph from "@/blocks/agent-glyph/AgentGlyph";
import Voice from "@/blocks/voice-edge/VoiceEdge";
import Killer from "@/blocks/time-killer/TimeKiller";
import Lookup from "@/blocks/lookup/Lookup";
import Layer from "@/blocks/lookup/LookupLayer";
import Label from "@/blocks/status-reel/StatusLabel";
import Reel from "@/blocks/status-reel/StatusReel";
const long = "supercalifragilistic".repeat(15);
const base = { icon: "code", title: long, meta: long, verb: "Run", risk: "low" } as const;
const CASES: Record<string, ReactNode> = {
  "rewind-empty": <Rewind messages={[]} />,
  "rewind-one": <Rewind messages={[{ role: "user", text: "hi" }]} defaultOpen />,
  "rewind-compact-empty": <Rewind messages={[]} compact />,
  "rewind-long": <Rewind messages={[{ role: "user", text: long }, { role: "assistant", text: long }]} defaultOpen />,
  "run-empty": <Run steps={[]} />,
  "run-empty-ticker": <Run steps={[]} variant="ticker" />,
  "run-empty-timeline": <Run steps={[]} variant="timeline" />,
  "run-empty-deck": <Run steps={[]} variant="deck" />,
  "run-one": <Run steps={["x"]} />,
  "run-long": <Run steps={[long, long]} title={long} />,
  "bar-long": <Bar request={{ ...base, covers: long }} />,
  "bar-empty-list": <Bar request={{ ...base, title: "Remove", meta: "x", content: { kind: "list", items: [] } }} />,
  "bar-code-long": <Bar request={{ ...base, content: { kind: "code", lines: [long] } }} />,
  "bar-rows-long": <Bar request={{ ...base, content: { kind: "rows", rows: [[long, long]] } }} />,
  "bar-move-long": <Bar request={{ ...base, content: { kind: "move", from: [long, long], to: [long, long] } }} />,
  "tick-weird": <Tick defaultMinutes={-5} />,
  "tick-nan": <Tick defaultMinutes={NaN} />,
  "glyph-bad": <Glyph state={"nope" as never} />,
  "glyph-long": <Glyph state="done" text={long} />,
  "voice-nan": <Voice state="listening" level={NaN}><div style={{ height: 50 }} /></Voice>,
  "killer-long": <Killer thinking value={long} model={long} />,
  "lookup-empty": <Lookup messages={[]} />,
  "layer-empty": <Layer>{null}</Layer>,
  "label-bad": <Label state={"nope" as never} label="" />,
  "label-long": <Label state="working" label={long} onStop={() => {}} />,
  "reel-bad": <Reel defaultState={"nope" as never} />,
};
class Catch extends Component<{ children: ReactNode }, { e?: string }> {
  state: { e?: string } = {};
  static getDerivedStateFromError(e: Error) { return { e: e.message }; }
  render() { return this.state.e ? <p id="crash">{this.state.e}</p> : this.props.children; }
}
export default function Cases() {
  const [id, setId] = useState("");
  useEffect(() => setId(location.hash.slice(1)), []);
  return <main style={{ padding: 12 }}>{id && <Catch>{CASES[id]}</Catch>}</main>;
}
