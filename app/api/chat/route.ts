import { streamText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { merchantTools } from "../../../lib/tools";
import { TODAY } from "../../../lib/dates";

const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

export async function POST(req: Request) {
  const { messages } = await req.json();
  const result = streamText({
    model: openrouter(process.env.OPENROUTER_CHAT_MODEL ?? "nvidia/nemotron-3.5-super-vl:free"),
    system: `You answer a Shopify merchant's sales questions. Today is ${TODAY}. Turn phrases like "last week" (the last full Monday to Sunday week) or "this month" (1st to today) into exact YYYY-MM-DD dates, then make one tool call and answer from its result.`,
    messages,
    tools: merchantTools,
    maxSteps: 2,
  });
  return result.toDataStreamResponse();
}
