// app/chat/Chat.tsx
"use client";

import { useChat } from "@ai-sdk/react";
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { useEffect, useRef, useState } from "react";
import ApprovalBar from "@/components/approval-bar/ApprovalBar";
import type { Status } from "@/components/approval-bar/types";

/** AI SDK tool states, as Approval Bar statuses. */
const STATUS: Record<string, Status> = {
  "input-streaming": "loading",
  "input-available": "loading",
  "approval-requested": "pending",
  "approval-responded": "running",
  "output-available": "done",
  "output-denied": "denied",
  "output-error": "failed",
};

export default function Chat() {
  const { messages, sendMessage, addToolApprovalResponse } = useChat({
    // Sends your answer back to the server as soon as you give it.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const [text, setText] = useState("");
  // "Always allow for this task": tools trusted until this page is closed.
  const trusted = useRef(new Set<string>());

  useEffect(() => {
    for (const part of messages.at(-1)?.parts ?? []) {
      if (part.type.startsWith("tool-") && "state" in part && part.state === "approval-requested" && trusted.current.has(part.type)) {
        addToolApprovalResponse({ id: part.approval.id, approved: true });
      }
    }
  }, [messages, addToolApprovalResponse]);

  return (
    <div className="mx-auto flex max-w-[660px] flex-col gap-3 p-4">
      {messages.map((message) =>
        message.parts.map((part, i) => {
          const key = `${message.id}-${i}`;
          if (part.type === "text") return <p key={key}>{part.text}</p>;
          if (part.type !== "tool-runTests" || !("state" in part)) return null;
          const command = (part.input as { command?: string } | undefined)?.command ?? "";
          return (
            <ApprovalBar
              key={key}
              request={{ icon: "code", title: "Run tests", meta: command, verb: "Run", risk: "low", content: { kind: "code", lines: [`$ ${command}`] } }}
              status={STATUS[part.state] ?? "loading"}
              onDecide={({ approved, scope }) => {
                if (!part.approval) return;
                if (scope === "task") trusted.current.add(part.type);
                addToolApprovalResponse({ id: part.approval.id, approved });
              }}
            />
          );
        }),
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          sendMessage({ text });
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" placeholder="Ask the agent to run the tests" className="w-full rounded-full border px-4 py-3" />
      </form>
    </div>
  );
}
