import { useEffect, useMemo, useRef, useState } from "react";
import type { LookupMessage } from "./data";
import { putBack, takeOut, runReply, type OnAsk, type ReplyStatus } from "./reply";
import type { Anchor } from "./text";

export interface SideMessage extends LookupMessage {
  /** Set on assistant replies only. */
  status?: ReplyStatus;
}

export interface SideThread {
  id: string;
  anchor: Anchor;
  /** The message the excerpt came from. */
  messageText: string;
  messages: SideMessage[];
  draft: string;
  /** The side log's scroll position, if the reader had scrolled up. */
  scroll?: number;
}

const idOf = (a: Anchor) => `${a.messageId}:${a.start}-${a.end}`;

export const isBusy = (t: SideThread) => ["thinking", "streaming"].includes(t.messages.at(-1)?.status ?? "");

const asStopped = (t: SideThread): SideThread => ({ ...t, messages: t.messages.map((m) => (m.status === "thinking" || m.status === "streaming" ? { ...m, status: "stopped" } : m)) });

/** One side thread per excerpt, kept apart from the main chat. Replies keep running while minimized. */
export function useThreads(onAsk: OnAsk, initial: SideThread[] = []) {
  // A reply cannot resume after a reload, so restored ones show as stopped, with Retry.
  const [threads, setThreads] = useState<SideThread[]>(() => initial.map(asStopped));
  const [openId, setOpenId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<SideThread | null>(null);
  // False for a preview note, which must not take focus or react to clicks elsewhere.
  const [byReader, setByReader] = useState(false);
  const running = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const all = running.current;
    return () => all.forEach((c) => c.abort());
  }, []);

  const update = (id: string, change: (t: SideThread) => SideThread) => setThreads((all) => all.map((t) => (t.id === id ? change(t) : t)));

  /** Answer `prompt` as the turn after `history`, replacing anything that followed. */
  const reply = (thread: SideThread, history: SideMessage[], prompt: string) => {
    const question: SideMessage = { id: `${thread.id}/${history.length}`, role: "user", text: prompt };
    const answerId = `${thread.id}/${history.length + 1}`;
    update(thread.id, (t) => ({ ...t, messages: [...history, question, { id: answerId, role: "assistant", text: "", status: "thinking" }] }));
    const stop = new AbortController();
    running.current.set(thread.id, stop);
    const context = { anchor: thread.anchor, messageText: thread.messageText, history: history.map(({ role, text }) => ({ role, text })), signal: stop.signal };
    void runReply(
      () => onAsk(prompt, context),
      stop.signal,
      (status, text) => running.current.get(thread.id) === stop && update(thread.id, (t) => ({ ...t, messages: t.messages.map((m) => (m.id === answerId ? { ...m, status, text } : m)) })),
    );
  };

  return {
    threads,
    byReader,
    /** Replace everything with a preview note, or nothing. */
    load(thread: SideThread | null, isOpen: boolean) {
      running.current.forEach((c) => c.abort());
      running.current.clear();
      setThreads(thread ? [thread] : []);
      setOpenId(thread && isOpen ? thread.id : null);
      setRemoved(null);
      setByReader(false);
    },
    anchors: useMemo(() => threads.map((t) => t.anchor), [threads]),
    open: threads.find((t) => t.id === openId) ?? null,
    /** Asking about the same excerpt again reopens its thread. */
    start(anchor: Anchor, messageText: string, reader = true) {
      const id = idOf(anchor);
      setThreads((all) => (all.some((t) => t.id === id) ? all : [...all, { id, anchor, messageText, messages: [], draft: "" }]));
      setOpenId(id);
      setByReader(reader);
    },
    /** The last deleted thread, while it can still be undone. */
    removed,
    remove(id: string) {
      running.current.get(id)?.abort();
      running.current.delete(id);
      const out = takeOut(threads, id);
      setThreads(out.rest);
      setRemoved(out.removed as SideThread | null);
      if (id === openId) setOpenId(null);
    },
    undo() {
      if (removed) setThreads((all) => putBack(all, removed));
      setRemoved(null);
    },
    forget: () => setRemoved(null),
    reopen(id: string) {
      setOpenId(id);
      setByReader(true);
    },
    /** A thread with nothing in it leaves no marker or highlight behind. */
    minimize() {
      setThreads((all) => all.filter((t) => t.id !== openId || t.messages.length > 0 || t.draft.trim() !== ""));
      setOpenId(null);
    },
    setScroll: (id: string, scroll: number | undefined) => update(id, (t) => (t.scroll === scroll ? t : { ...t, scroll })),
    setDraft: (id: string, draft: string) => update(id, (t) => ({ ...t, draft })),
    ask(thread: SideThread, prompt: string) {
      if (!isBusy(thread)) reply(thread, thread.messages, prompt);
    },
    retry(thread: SideThread) {
      const history = thread.messages.slice(0, -2);
      const question = thread.messages.at(-2);
      if (question && !isBusy(thread)) reply(thread, history, question.text);
    },
    stop: (id: string) => running.current.get(id)?.abort(),
  };
}

export type Threads = ReturnType<typeof useThreads>;
