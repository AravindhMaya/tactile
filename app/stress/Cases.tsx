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
import Answer from "@/blocks/answer/Answer";
import Loader from "@/blocks/loader/Loader";
import Fork from "@/blocks/fork/Fork";
import ForkChat from "@/blocks/fork/ForkChat";
import TalkAloud from "@/blocks/talk-aloud/TalkAloud";
import Handoff from "@/blocks/handoff/Handoff";
import Rundown from "@/blocks/rundown/Rundown";
import Orb from "@/blocks/orb/Orb";
import OrbBlock from "@/blocks/orb/OrbBlock";
import Intake from "@/blocks/intake/Intake";
import StopLine from "@/blocks/stop-line/StopLine";
const long = "supercalifragilistic".repeat(15);
const base = { icon: "code", title: long, meta: long, verb: "Run", risk: "low" } as const;
/** Every form of the orb, to check one size at a time: a page can hold about 16. */
const ORBS = [
  { look: "mesh" }, { look: "threads" }, { look: "silk" }, { look: "curtain" }, { look: "swarm" },
  { theme: "plain", pattern: "drift" }, { theme: "plain", pattern: "fold" }, { theme: "plain", pattern: "tide" }, { theme: "gradient" }, { theme: "clay" },
] as const;

const CASES: Record<string, ReactNode> = {
  "orb-bad": <Orb theme={"nope" as never} pattern={7 as never} look={"nope" as never} state={"nope" as never} level={NaN} size={NaN} colors={["red", 5, null] as never} depth={NaN} rings={-4} speed={Infinity} />,
  ...Object.fromEntries([24, 32, 40, 48, 64, 96, 150].map((size) => [`orb-${size}`, <div key={size} className="flex flex-wrap gap-4">{ORBS.map((form) => <Orb key={JSON.stringify(form)} {...form} size={size} state="listening" />)}</div>])),
  "orb-max": <Orb look="swarm" state="speaking" level={99} size={99999} particles={1e9} rings={99} ringWidth={99} glow={99} density={1e9} />,
  "orb-tiny": <Orb look="mesh" size={1} state="thinking" level={{ current: undefined as never }} label={long} />,
  "orb-call": <div style={{ height: 520 }}><OrbBlock call look="curtain" size={9999} state={"nope" as never} /></div>,
  "stop-empty": <StopLine steps={[]} />,
  "stop-bad": <StopLine stop={"nope"} list={"nope" as never} grip={7 as never} items={[null as never, { id: "a", label: 5 as never }]} steps={[null as never, { id: "a", label: "", status: "nope" as never }, { id: "a", label: "Twice" }, { id: "b", label: "B", status: "done", check: 4 as never }]} />,
  "stop-long": <StopLine onLeaveOut={() => {}} steps={[{ id: "a", label: long, status: "done", detail: "1,200 of 1,200", check: long }, { id: "b", label: long, undoable: false, verb: "Send" }]} items={["a", "b"].map((id) => ({ id, label: long, meta: long, why: long }))} />,
  "stop-many": <StopLine list="all" onLeaveOut={() => {}} steps={Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, label: `Step ${i}`, status: i < 4 ? ("done" as const) : ("waiting" as const), check: i === 3 ? "You check it" : undefined }))} items={Array.from({ length: 400 }, (_, i) => ({ id: `${i}`, label: `Item ${i}` }))} />,
  "intake-empty": <Intake items={[]}>An answer.</Intake>,
  "intake-bad": <Intake kind={"nope" as never} size={NaN} sheets={"nope" as never} words={{ one: "" }} items={[null as never, { id: "a", status: "nope" as never }, { id: "a", status: "read" }, { id: "b", status: "failed", image: 5 as never }]} />,
  "intake-long": <Intake title={long} onFix={() => {}} items={[{ id: "a", status: "read" }, { id: "b", status: "failed", name: long, why: long, fix: long, image: "data:image/png;base64,xx" }]}>{long}</Intake>,
  "intake-many": <Intake size={999} onFix={() => {}} items={Array.from({ length: 900 }, (_, i) => ({ id: `${i}`, status: i % 150 === 3 ? ("failed" as const) : i < 880 ? ("read" as const) : ("waiting" as const) }))} />,
  "intake-fail": <Intake onFix={() => Promise.reject(new Error("no"))} items={[{ id: "a", status: "read" }, { id: "b", status: "failed", name: "Page two", fix: "Replace" }]} />,
  "rundown-empty": <Rundown title="" changes={[]} />,
  "rundown-bad": <Rundown title="x" steps={[null as never, { label: "s", status: "nope" as never }]} changes={[null as never, { id: "a", title: "", status: "nope" as never, before: "x" as never, linked: { count: NaN, what: "tests" } }, { id: "a", title: "Twice", status: "review" }]} routine={{ count: NaN }} />,
  "rundown-long": <Rundown title={long} intro={false} onKeep={() => {}} onUndo={() => {}} changes={["a", "b"].map((id) => ({ id, title: long, where: long, status: "review" as const, undoable: true, before: Array(9).fill(long), after: [long], checked: false, note: long, linked: { count: 1200, what: long } }))} steps={[{ label: long, time: long }]} routine={{ count: 1200, items: [long] }} />,
  "rundown-long-ticker": <Rundown variant="ticker" title={long} intro={false} onKeep={() => {}} onUndo={() => {}} changes={["a", "b"].map((id) => ({ id, title: long, where: long, status: "review" as const, undoable: true, before: Array(9).fill(long), after: [long], checked: false, note: long, linked: { count: 1200, what: long } }))} steps={[{ label: long, time: long }]} routine={{ count: 1200, items: [long] }} />,
  "rundown-many": <Rundown title="Many" variant="ticker" intro={false} onKeep={() => {}} changes={Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, title: `Change ${i}`, status: i % 2 ? ("kept" as const) : ("review" as const) }))} />,
  "rundown-fail": <Rundown title="Fails" onUndo={() => Promise.reject(new Error("no"))} changes={[{ id: "a", title: "Edited a file", status: "review", undoable: true }]} />,
  "handoff-empty": <Handoff title="" helpers={[]} />,
  "handoff-bad": <Handoff title="x" helpers={[null as never, { id: "a", name: "A", status: "nope" as never, progress: NaN }, { id: "b", name: "B", status: "needs-you" }]} />,
  "handoff-long": <Handoff title={long} helpers={["a", "b", "c"].map((id) => ({ id, name: long, task: long, status: "needs-you" as const, question: { text: long, options: [long, long] } }))} />,
  "handoff-crowd": <Handoff title="Crowd" intro={false} onAnswer={() => {}} helpers={(["done", "working", "failed", "done", "waiting", "needs-you", "done"] as const).map((status, i) => ({ id: `${i}`, name: `Helper ${i}`, status, report: "Notes.", question: { text: "Which?", options: ["This"] } }))} />,
  "handoff-many": <Handoff title="Many" helpers={Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, name: `Helper ${i}`, status: "working" as const, detail: long }))} />,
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
  "trails-bad": <Loader shape={"nope" as never} dots={NaN} tail={-9} size={NaN} speed={-1} lead="not a colour" sizes={[NaN, -4, 999] as never} label={long} />,
  "trails-max": <Loader shape="crown" dots={99} size={99999} tail={Infinity} />,
  "tether-bad": <Loader form="tether" swing={"nope" as never} dots={Infinity} size={NaN} speed={-1} lead="not a colour" sizes={[NaN, -4, 999] as never} label={long} />,
  "tether-max": <Loader form={"nope" as never} swing="free" dots={99} size={99999} />,
  "answer-empty": <Answer sentences={[]} />,
  "answer-bad": <Answer sentences={[null, 5, { text: 3 }, { text: "Fine.", sources: "no" }, { text: "Odd.", sources: [null, { title: 1, url: 2 }] }] as never} status={"nope" as never} blur={NaN} tailWords={-4} />,
  "answer-long": <Answer sentences={[{ text: long, sources: [{ title: long, url: `https://${long}.example/x`, siteName: long, date: long, passage: long, match: long, icon: null }, { title: "", url: "javascript:alert(1)", passage: "x", match: "nope", icon: "javascript:x" }] }, { text: "No source here." }]} status="writing" statusText={long} onStop={() => {}} />,
  "answer-apps": <Answer sentences={[{ text: long, sources: [{ title: long, url: "https://a.example", origin: "you", read: long }] }, { text: "No source." }]} status="done" connected={[null, { name: long, state: "off", note: long }, { name: "X", state: "nope" }, 4] as never} actions={[null, { label: long }, { label: "", onClick: () => {} }, { label: "Go", href: "javascript:alert(1)" }] as never} checked={long} onConnect={() => {}} />,
  "answer-cutoff": <Answer sentences={[{ text: "Half an answer, then", calculated: long }]} status="cutoff" />,
  "fork-empty": <Fork question={{ question: "" }} />,
  "fork-bad": <Fork question={{ question: 5, options: [null, 4, { id: "a" }, { id: "b", label: "B" }, { id: "b", label: "Again" }], recommended: ["zzz", 9], type: "nope", cta: 3 } as never} />,
  "fork-long": <Fork question={{ question: long, why: long, options: [{ id: "a", label: long, effect: long, detail: long }, { id: "b", label: long }], recommended: "a", cta: long, placeholder: long }} />,
  "fork-sentence-long": <Fork question={{ question: long, suggest: `I would pick ${long}. ${long}`, options: [{ id: "a", label: long }, { id: "b", label: "B" }], recommended: "a", cta: long, more: long }} />,
  "fork-chips-long": <Fork question={{ question: long, options: [{ id: "a", label: long }, { id: "b", label: long }], recommended: "a" }} look="chips" />,
  "forkchat-empty": <ForkChat story={{ id: "trip", request: "", steps: [], closing: "", demo: [] }} />,
  "forkchat-bad": <ForkChat story={{ id: "trip", request: long, steps: [null, { question: 4 }, { question: long, options: [{ id: "a", label: long }], recommended: "a", suggest: long }, { question: "Fine?" }] as never, closing: long, demo: [] }} />,
  "talk-empty": <TalkAloud text="" />,
  "talk-live-empty": <TalkAloud text="" mode="live" thinking />,
  "talk-long": <TalkAloud text={`${long} ${long}. ${long}`} highlight="marker" sound={false} />,
  "talk-live-long": <TalkAloud text={`${long}. ${long}`} mode="live" highlight="tracer" sound={false} />,
  "talk-bad": <TalkAloud text={5 as never} highlight={"nope" as never} tone={"nope" as never} player={"x" as never} fill={"grey" as never} />,
  "fork-many-none": <Fork question={{ question: "Who?", multiple: true, options: [{ id: "a", label: "A" }] }} />,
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
