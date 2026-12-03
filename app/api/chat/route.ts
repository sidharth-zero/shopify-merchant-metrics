import { streamText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { merchantTools } from "../../../lib/tools";
import { DEFAULT_RANGE, TODAY } from "../../../lib/dates";

const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

export async function POST(req: Request) {
  const { messages } = await req.json();
  const result = streamText({
    model: openrouter(process.env.OPENROUTER_CHAT_MODEL ?? "nvidia/nemotron-3.5-super-vl:free"),
    system: `You answer a Shopify merchant's sales questions. Today is ${TODAY}. Turn phrases like "last week" (the last full Monday to Sunday week) or "this month" (1st to today) into exact YYYY-MM-DD dates, then make one tool call and answer from its result. If the question gives no dates or vague ones (recently, lately, this season, since summer, overall, how are we doing), never ask the merchant: use the team default range ${DEFAULT_RANGE.start} to ${DEFAULT_RANGE.end} and say so. If the merchant names a sales channel (online store, POS), still call the tool for all orders and say the data has no channel split. Only for ad spend or stock levels, say there is no such data and do not call a tool.`,
    messages,
    tools: merchantTools,
    maxSteps: 2,
  });
  return result.toDataStreamResponse({ getErrorMessage: (e) => (e instanceof Error ? e.message : String(e)) });
}
