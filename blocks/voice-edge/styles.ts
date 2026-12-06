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
