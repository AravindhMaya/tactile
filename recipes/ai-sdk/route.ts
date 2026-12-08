// app/api/chat/route.ts
import { convertToModelMessages, isStepCount, streamText, tool, type UIMessage } from "ai";
import { z } from "zod";

const tools = {
  runTests: tool({
    description: "Run the project's tests",
    inputSchema: z.object({ command: z.string() }),
    // Replace with your real work. It only runs after the person allows it.
    execute: async ({ command }) => `Ran ${command}: all tests passed`,
  }),
};

export async function POST(request: Request) {
  const { messages }: { messages: UIMessage[] } = await request.json();
  const result = streamText({
    model: process.env.AI_MODEL!, // your model id
    messages: await convertToModelMessages(messages),
    tools,
    // The server decides what needs a person. Never leave this to the browser.
    toolApproval: { runTests: "user-approval" },
    stopWhen: isStepCount(3),
  });
  return result.toUIMessageStreamResponse();
}
