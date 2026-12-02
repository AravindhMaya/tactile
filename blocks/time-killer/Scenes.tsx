import { GROUND, PLAYER, SCENE_H, type Game, type Thing } from "./game";
import { Coin, GameOver, Ghost, LoadingBar, ORANGE, Pip, Post, Zap, type Pose } from "./Sprites";

export type SceneProps = { game: Game; clock: number; still: boolean };

const frameOf = (clock: number, rate: number, still: boolean) => (still ? 0 : Math.floor(clock * rate) % 2);

function Things({ game, clock, still }: SceneProps) {
  return game.things.map((o: Thing, i) => {
    const top = GROUND - o.y - o.h;
    const hover = o.type === "ghost" && !still ? Math.sin(clock * 3 + o.w + i) * 1.5 : 0;
    return (
      <g key={i} transform={`translate(${o.x} ${top + hover})`}>
        {o.type === "coin" ? <Coin frame={still ? 0 : Math.floor(clock * 7)} />
          : o.type === "ghost" ? <Ghost frame={frameOf(clock, 4, still)} />
          : o.type === "post" ? <Post />
          : o.type === "zap" ? <Zap w={o.w} h={o.h} frame={still ? 0 : Math.floor(clock * 10)} />
          : <LoadingBar w={o.w} h={o.h} sweep={still ? 0.5 : (clock * 0.8) % 1} />}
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

/** Quiet ground: one thin, faint line with a few long breaks. */
function Floor({ game }: { game: Game }) {
  return (
    <line x1={12} x2={game.width - 12} y1={GROUND + 1.5} y2={GROUND + 1.5} className="stroke-tactile-muted" strokeWidth={1} opacity={0.4}
      strokeDasharray="90 10 40 10 140 10 24 10 110 10 60 10 170 10 32 10" strokeDashoffset={game.dist % 746} />
  );
}

const Over = ({ game }: { game: Game }) =>
  game.phase === "over" ? <g transform={`translate(${Math.round(game.width / 2) - 53} 46)`}><GameOver /></g> : null;

export function RunnerScene(p: SceneProps) {
  const { game } = p;
  const pose: Pose = game.phase === "over" ? "crash" : game.y > 0 ? "jump" : game.phase === "play" ? "run" : "idle";
  return (
    <svg width="100%" height={SCENE_H} aria-hidden="true">
      <Floor game={game} />
      <Things {...p} />
      <Player {...p} pose={pose} rate={8} />
      <Over game={game} />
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
      <Over game={game} />
    </svg>
  );
}
