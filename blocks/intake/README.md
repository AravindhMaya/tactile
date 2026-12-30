# Intake

What the agent took in, and the one thing it couldn't.

Agent state: **Tool use**. Gesture: **Press**.

![Intake: pages go in, a blurred one is set aside, then replaced under the answer](preview.gif)

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/intake.json
```

No packages are added. Needs Tailwind CSS v4.

## Use

`Intake` wraps the agent's answer. Your app reads the files and says where each item stands; `Intake` draws it.

```tsx
import Intake from "@/components/intake/Intake";

<Intake
  title="December bills"
  kind="page"
  items={[
    { id: "1", status: "read", image: "/thumbs/1.webp" },
    { id: "2", status: "failed", image: "/thumbs/2.webp", name: "Kestrel delivery note", why: "Page 2 is blurred", fix: "Replace" },
  ]}
  ready={!streaming}
  onFix={async (id) => {
    mark(id, "reading");
    await replacePage(id);
    mark(id, "read");
  }}
  onFixAll={replacePages}
  onLeaveOut={(ids) => ids.forEach((id) => mark(id, "out"))}
  onUndo={(ids) => ids.forEach((id) => mark(id, "failed"))}
  onClose={stopTheRun}
  closed={closed}
  onRestart={startTheRun}
  from={fileChip}
>
  <Answer />
</Intake>;
```

## What happens

1. **One quiet line.** Sheets feed into a small slot and the line counts them. Pass `from`, a ref to the file in the person's message, and the first sheet leaves from there.
2. **Set aside.** A `failed` item comes back out of the slot and waits beside it, with a dashed edge. The rest carry on.
3. **The answer.** Your `children` sit under the line. Set `ready={false}` until the answer is written.
4. **One thing to do.** The item then moves under the answer, with its name, what is wrong and a button to put it right. Press its picture for a closer look. Several items share one row that opens.
5. **Back in.** Set the item to `reading` and it returns to the slot. Set it to `read` and the row is gone.
6. **Or go on without it.** Leave out folds the row away and the line keeps count: "Read 23 of 24 pages · 1 left out", with Undo.
7. **Or end it.** The × shows while it reads. One line stays: "Closed. Nothing was used.", with Start again.

## Items

| Field | What it is |
| --- | --- |
| `id`, `status` | `waiting`, `reading`, `read`, `failed` or `out` (a person left it out). An unknown status counts as waiting. |
| `image` | A small picture of the real thing. Without one, or if it won't load, an icon is drawn. |
| `name`, `why`, `fix` | Shown if it fails: what it is, what is wrong in a few words, and the button. |

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `kind` | `"page"` | `page`, `photo`, `email`, `row` or `call`. Picks the icon and the words. |
| `words` | | Your own words: `{ one, many, doing, done, all }`. `all` is the button for several: "Replace all". |
| `sheets` | `"image"` | `"icon"` draws a plain sheet for every item. |
| `size` | `22` | Width of a sheet in the slot, 16 to 40. |
| `ready` | `true` | Set to false while the answer is still being written. |
| `onFix` | | Called by the button. Return a promise to show "Working…"; reject it and the row says it didn't work. Without it there is no button. |
| `onFixAll` | | Called with the ids of every failed item when there are several. |
| `onLeaveOut`, `onUndo` | | Called with ids. Set them to `out`, or back to `failed`. |
| `onClose`, `closed`, `onRestart` | | The × and what follows. Leave out `onClose` if your app has its own stop button. |
| `from` | | A ref to where the first sheet leaves from. |
| `fill` | page theme | `"light"` or `"dark"`. |

## Honest by design

Intake can't tell whether a page was read. It shows what your app reports, so report a page as `failed` if you are not sure. Tell the model what is missing or left out too, so the answer says what it can't confirm. The closed line says nothing was used, so drop what was read when `onClose` is called.

## Good for, and not for

Use it when an agent goes through a known number of things and some may not be usable: scans, photos, inboxes, imports, recordings. Leave it out for one short file, a web search with no total, or the steps an agent takes. AI running status covers steps.

## Accessibility

The line is a live status that speaks at the start, when something is set aside and at the end, not for every item. The picture and the button are ordinary buttons with 44px targets, and when a row folds away focus moves to the next one, or to the status. With reduced motion, sheets change in place and nothing flies.

## Sample pictures

The garden photos are crops of CC0 photographs that come with scikit-image (`brick`, `gravel` and `grass`), with colour added. The papers and emails were made for this demo. They are not part of the install.

## Idea origin

A ticket machine that hands back a ticket it can't read, and the gap in most uploads: "done" means the file arrived, not that every page was read.
