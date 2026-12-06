/**
 * The block's CSS. Plain numbers (--ve-lv) are registered, so gradients ease between voice levels
 * instead of stepping. The keyframes are only applied when the reader hasn't asked for less motion.
 */
export const CSS = `
@property --ve-lv { syntax: "<number>"; inherits: false; initial-value: 0; }
.ve-root { --ve-ac: light-dark(#2f6bff, #6ea8ff); --ve-ac2: light-dark(#9a4dff, #c79bff); }
.ve-room { transition: --ve-lv 160ms linear; }
.ve-room[data-still] { transition: none; }
.ve-horizon { background: radial-gradient(130% calc(36% + var(--ve-lv) * 54%) at 50% 106%, color-mix(in oklab, var(--ve-c) calc(26% + var(--ve-lv) * 64%), transparent), transparent 74%); }
.ve-light { background: radial-gradient(62% calc(24% + var(--ve-lv) * 30%) at 50% 90%, color-mix(in oklab, var(--ve-c) calc(14% + var(--ve-lv) * 56%), transparent), transparent 100%); }
.ve-edge { background: radial-gradient(ellipse 100% 100% at 50% 86%, transparent calc(80% - var(--ve-lv) * 42%), color-mix(in oklab, var(--ve-c) calc(8% + var(--ve-lv) * 42%), transparent) 100%); }
@keyframes ve-breathe { 0%, 100% { transform: scale(1); opacity: .5; } 50% { transform: scale(1.22); opacity: .12; } }
@keyframes ve-dot { 0%, 80%, 100% { transform: translateY(0); opacity: .5; } 40% { transform: translateY(-4px); opacity: 1; } }
@keyframes ve-think { 0%, 100% { opacity: .75; } 50% { opacity: 1; } }
@keyframes ve-dim { 0%, 100% { opacity: .45; } 50% { opacity: .8; } }
.ve-breathe { animation: ve-breathe 3.2s ease-in-out infinite; }
.ve-dot { animation: ve-dot 1s ease-in-out infinite; }
.ve-think { animation: ve-think 2.4s ease-in-out infinite; }
.ve-dim { animation: ve-dim 1.8s ease-in-out infinite; }
`;

/** The edge ring around the composer: the bright part spreads from the centre with the voice. */
export const RING_CSS = `
@property --ve-l { syntax: "<number>"; inherits: true; initial-value: 8; }
@property --ve-g { syntax: "<number>"; inherits: true; initial-value: 0; }
.ve-wrap { --ve-hot: var(--ve-ac); --ve-dim: color-mix(in srgb, var(--ve-hot) 26%, transparent); transition: --ve-l 100ms linear, --ve-g 100ms linear; }
.ve-wrap[data-voice="speaking"] { --ve-hot: var(--ve-ac2); }
.ve-wrap[data-still] { transition: none; }
.ve-edge { position: absolute; inset: -2px; border-radius: inherit; pointer-events: none; --ve-bg: var(--ve-dim); }
.ve-ring { position: absolute; inset: 0; border-radius: inherit; padding: 2px; box-sizing: border-box; background: var(--ve-bg); -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask-composite: exclude; }
.ve-blur { filter: blur(12px); opacity: .25; padding: 5px; transition: opacity .5s; }
.ve-wrap:is([data-voice="listening"], [data-voice="speaking"], [data-voice="ending"], [data-voice="typing"]) .ve-edge { --ve-bg: linear-gradient(90deg, var(--ve-dim), var(--ve-dim) calc(50% - var(--ve-l) * 1%), var(--ve-hot) 50%, var(--ve-dim) calc(50% + var(--ve-l) * 1%), var(--ve-dim)); }
.ve-wrap:is([data-voice="listening"], [data-voice="speaking"]) .ve-blur { opacity: calc(.3 + var(--ve-g) * .7); filter: blur(calc(8px + var(--ve-g) * 20px)); padding: calc(3px + var(--ve-g) * 7px); }
.ve-wrap[data-voice="typing"] .ve-edge { opacity: .8; }
.ve-wrap[data-voice="typing"] .ve-blur { opacity: calc(.25 + var(--ve-g) * .5); filter: blur(calc(8px + var(--ve-g) * 14px)); padding: calc(3px + var(--ve-g) * 5px); }
.ve-wrap[data-voice="ending"] .ve-blur { opacity: .9; }
.ve-wrap[data-voice="thinking"] .ve-edge { --ve-bg: linear-gradient(90deg, var(--ve-dim), color-mix(in srgb, var(--ve-ac2) 55%, transparent), var(--ve-dim)); }
.ve-wrap[data-voice="thinking"] .ve-blur { opacity: .4; }
@keyframes ve-contract { from { --ve-l: 34; } to { --ve-l: 3; } }
@keyframes ve-slide { to { background-position-x: 700px; } }
.ve-wrap[data-voice="ending"]:not([data-still]) .ve-edge { animation: ve-contract 1s ease-in forwards; }
.ve-wrap[data-voice="thinking"]:not([data-still]) .ve-ring { background-size: 700px 100%; animation: ve-slide 4.5s linear infinite; }
`;
