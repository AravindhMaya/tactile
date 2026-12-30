# Working on Tactile

Tactile is a library of small, interactive React components ("blocks") for the moments an AI agent is at work. The goal is one new, distinct block a day that professionals can install in a minute.

## How an idea becomes a block

1. **Start from a gap, not a look.** Name the agent moment and what goes wrong in it today. Voice Edge began with "you can't tell when your turn has ended". If you can't name the gap, stop.
2. **Check it is new.** Read `lib/registry.json`. Two blocks may share a state, never an idea.
3. **Go wide.** Show two to six real directions side by side, moving, on the same example. Give each a name and the job it is best at.
4. **Pick one.** The author chooses. Mixing the base of one with a detail of another is normal.
5. **Build the smallest useful version.** One behaviour. Add the next only when that one feels right. Handoff was rebuilt this way after a first version that did too much.
6. **Put it in a real screen.** A short, believable chat, on desktop and phone. Change the block to suit the scene.
7. **Cut.** Remove any control that repeats another, any symbol that needs explaining, any colour that carries no meaning.
8. **Make it quiet.** The calm version is the default. Louder looks stay as options, one at a time.
9. **Finish.** Phone, keyboard, screen reader, contrast, reduced motion, bad data, tests, words.

### Signs an idea is wrong
- It needs a legend. Rewind's first dots, diamonds and branch curves became a plain ruler.
- It replaces the host's product instead of wrapping it. Lookup became a layer over any chat.
- It only looks good large. Loader went from 80px to 18px once it sat in a line of text.
- Its tile looks like another tile. Rundown now starts at the review.

## Review every block as five staff-level people

- **Product:** a real moment, unlike our other blocks, easy to adopt?
- **Design:** clear at a glance, calm, right in dark, light and phone width?
- **Engineering:** small, typed, tested, safe with bad data, no demo code shipped?
- **Accessibility:** keyboard, focus, screen reader, 4.5:1 text, 44px targets, reduced motion?
- **Words:** short, plain, specific, honest about limits?

## Rules for every block

- **Live tile.** The homepage tile is the real component on a loop, never an image. It starts at the moment that makes the block different, and holds still under reduced motion.
- **Preview with controls.** The block page shows the block on a stage, with its settings in a panel on the right. A change shows at once and is kept in the link. Give each prop worth tuning a `control` in the registry. Choices that change the whole look sit under the stage (`stage: true`).
- **Light to install.** One command, few files, few or no packages, no provider or setup. Use CSS or SVG before a library.
- **Tokens only.** Colours come from `--tactile-*`. No shadcn styling, no web fonts, no new button or tab shapes.
- **Motion explains.** Movement may bounce a little; size never does. Anything can be interrupted. Rest off screen.
- **Logic apart from drawing.** Plain functions with tests.

## In context

Desktop and phone are two different stories, not one story at two sizes.

- **Different person, place and need.** Desktop is someone at work with time to look closely. Phone is someone on the move with one hand and one question.
- **Different flow.** Desktop can compare, open detail and use hover. Phone shows one decision at a time, tap only, with detail in a sheet from the bottom.
- **Different content.** Do not reuse the app, the request or the conversation. A coding agent on desktop might be a delivery or travel agent on phone.
- **Clean.** One request, one reply and the block. No extra panels, badges or filler. The block is the first thing you notice.
- **Already at work.** The scene opens at the moment the block matters.
- **Responsive for real.** The block adapts to the space it is given, not only to the window. Check it at 320, 390, 768 and 1280px, with long words and large text.

Orb, Time Killer and Rewind already do this. Use them as the model.

## Code

- **One job for each file.** Aim for under 150 lines. Past 250, split it: state in a hook, maths in a plain file, drawing in the component.
- **The app owns the data.** A block takes props and calls back. It never fetches, stores or decides permissions. Demo data lives in the demo file, which is not installed.
- **Few effects.** Work a value out while rendering when you can. Use an effect only for timers, events, the DOM or animation, and clean it up. Never switch off the hooks lint rule without a comment that says why.
- **Every state has a name.** Use one status such as `"running" | "failed"`, not several true/false flags.
- **Bad input never breaks the screen.** Handle missing, empty, very long and unknown values, and numbers out of range. Add the case to `app/stress`.
- **No loose types.** No `any`, and no silencing the compiler. Export the types people need.
- **Values have names.** Durations, springs and sizes are named at the top of the file. Colours are tokens.
- **Cheap to run.** Animate transform and opacity. Values that change every frame go in a ref, not state. Stop off screen.
- **Works on the server.** Nothing reads `window` while rendering.
- **Readable.** One statement a line. Comments say why, not what.
- **Small on purpose.** A new package needs a reason in the pull request. Aim for under 10 files and 40 KB of source.
- **Tested where it can break.** Maths and rules get unit tests. Clicks, keys and focus get a browser test. A bug fix starts with a test that fails.

Blocks install on their own, so a small helper may be repeated in two blocks. Use another block inside a block only when it is truly part of it, as Handoff does with Fork, and list its files in the registry so the install still works alone.

## Words

- A description is one sentence. The longer text is three sentences at most.
- "How it works" is for someone installing it: what to pass in and what happens. Leave out internals.
- Buttons are verbs. Say what can't be undone.

## Adding a block

See "Add a block" in `README.md`. Then run:

```bash
npm run registry && npm run typecheck && npm run lint && npm test && npm run check:install
```

## Working rules

- Pitch before building: name, agent state, interaction, what can be tuned, accessibility.
- Work on a branch and share the preview. **Never push or merge to `main` without a clear yes from the author.** `main` is live.
- Make targeted edits. A fix must not change how a block looks or behaves unless asked.
- Say what you tested and what you did not.
- Never commit secrets.
