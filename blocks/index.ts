// Slug -> live component. Adding a block: create blocks/<slug>/, then add one line here.
import type { ComponentType } from "react";
import Tick from "./tick/Tick";
import AiRunningStatus from "./ai-running-status/AiRunningStatus";
import TimeKiller from "./time-killer/TimeKiller";
import Rewind from "./rewind/Rewind";
import AgentGlyph from "./agent-glyph/AgentGlyph";
import IconMorphBlock from "./icon-morph/IconMorphBlock";
import Lookup from "./lookup/Lookup";
import OrbBlock from "./orb/OrbBlock";
import VoiceEdgeBlock from "./voice-edge/VoiceEdgeBlock";
import ApprovalBarBlock from "./approval-bar/ApprovalBarBlock";
import StatusReelBlock from "./status-reel/StatusReelBlock";
import AnswerBlock from "./answer/AnswerBlock";
import LoaderBlock from "./loader/LoaderBlock";
import ForkBlock from "./fork/ForkBlock";
import TalkAloudBlock from "./talk-aloud/TalkAloudBlock";
import HandoffBlock from "./handoff/HandoffBlock";
import RundownBlock from "./rundown/RundownBlock";
import IntakeBlock from "./intake/IntakeBlock";
import StopLineBlock from "./stop-line/StopLineBlock";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blockComponents: Record<string, ComponentType<any>> = {
  tick: Tick,
  "ai-running-status": AiRunningStatus,
  "time-killer": TimeKiller,
  rewind: Rewind,
  "agent-glyph": AgentGlyph,
  "icon-morph": IconMorphBlock,
  lookup: Lookup,
  orb: OrbBlock,
  "voice-edge": VoiceEdgeBlock,
  "approval-bar": ApprovalBarBlock,
  "status-reel": StatusReelBlock,
  answer: AnswerBlock,
  loader: LoaderBlock,
  fork: ForkBlock,
  "talk-aloud": TalkAloudBlock,
  handoff: HandoffBlock,
  rundown: RundownBlock,
  intake: IntakeBlock,
  "stop-line": StopLineBlock,
};
