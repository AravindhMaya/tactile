import { GROUND, PLAYER, SCENE_H, type Game, type Thing } from "./game";
import { Ghost, LoadingBar, ORANGE, Pip, type Pose } from "./Sprites";

export type SceneProps = { game: Game; clock: number; still: boolean };

const frameOf = (clock: number, rate: number, still: boolean) => (still ? 0 : Math.floor(clock * rate) % 2);

function Things({ game, clock, still }: SceneProps) {
  return game.things.map((o: Thing, i) => {
    const top = GROUND - o.y - o.h;
    if (o.type === "coin") return <rect key={i} x={o.x + 1} y={top + 1} width={8} height={8} fill={ORANGE} opacity={0.65} />;
    const hover = o.type === "ghost" && !still ? Math.sin(clock * 3 + o.w + i) * 1.5 : 0;
    return (
      <g key={i} transform={`translate(${o.x} ${top + hover})`}>
        {o.type === "ghost" ? <Ghost frame={frameOf(clock, 4, still)} /> : <LoadingBar w={o.w} h={o.h} sweep={still ? 0.5 : (clock * 0.8) % 1} />}
      </g>
    );
  });
}

function Player({ game, clock, still, pose, rate }: SceneProps & { pose: Pose; rate: number }) {
  return (
    <g transform={`translate(${PLAYER.x} ${GROUND - game.y - PLAYER.size + 2}) scale(2)`}>
      <Pip pose={pose} frame={frameOf(clock, rate, still)} blink={!still && clock % 3.4 > 3.25} />
    </g>
  );
}

function Floor({ game }: { game: Game }) {
  return (
    <line x1={12} x2={game.width - 12} y1={GROUND + 1} y2={GROUND + 1} className="stroke-tactile-muted" strokeWidth={2}
      strokeDasharray="2 6" strokeDashoffset={game.dist % 8} />
  );
}

export function RunnerScene(p: SceneProps) {
  const { game } = p;
  const pose: Pose = game.phase === "over" ? "crash" : game.y > 0 ? "jump" : game.phase === "play" ? "run" : "idle";
  return (
    <svg width="100%" height={SCENE_H} aria-hidden="true">
      <Floor game={game} />
      <Things {...p} />
      <Player {...p} pose={pose} rate={8} />
    </svg>
  );
}

export function GlideScene(p: SceneProps) {
  const { game, clock, still } = p;
  const flying = game.held && game.phase === "play";
  const pose: Pose = game.phase === "over" ? "crash" : flying ? "fly" : game.y > 0 ? "fall" : game.phase === "play" ? "run" : "idle";
  const feetY = GROUND - game.y;
  return (
    <svg width="100%" height={SCENE_H} aria-hidden="true">
      <Floor game={game} />
      <Things {...p} />
      {flying && <rect x={PLAYER.x + 10} y={feetY} width={8} height={frameOf(clock, 16, still) ? 8 : 12} fill={ORANGE} opacity={0.55} />}
      <Player {...p} pose={pose} rate={flying ? 10 : 7} />
    </svg>
  );
}
