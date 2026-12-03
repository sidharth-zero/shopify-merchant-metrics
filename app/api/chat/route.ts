import { createDataStreamResponse, formatDataStreamPart, generateText, type DataStreamWriter } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { merchantTools } from "../../../lib/tools";
import { DEFAULT_RANGE, TODAY } from "../../../lib/dates";
import { planQuestion } from "../../../lib/fallback";

const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

const SYSTEM = `You answer a Shopify merchant's sales questions. Today is ${TODAY}. Turn phrases like "last week" (the last full Monday to Sunday week) or "this month" (1st to today) into exact YYYY-MM-DD dates, then make one tool call and answer from its result. If the question gives no dates or vague ones (recently, lately, this season, since summer, overall, how are we doing), never ask the merchant: use the team default range ${DEFAULT_RANGE.start} to ${DEFAULT_RANGE.end} and say so. If the merchant names a sales channel (online store, POS), still call the tool for all orders and say the data has no channel split. Only for profit, margin or cost (the orders have no cost data), ad spend or stock levels, say there is no such data and do not call a tool. "Since summer" starts 2025-06-01.`;

const NO_DATA = "I don't have that data. This dashboard covers sales, returns and repeat customers from your Shopify orders only, so there is no product cost (so no profit or margin), ad spend or stock data to chart.";

function summarize(tool: string, r: any, start: string, end: string) {
  const range = `${start} to ${end}`;
  if (tool === "returns") {
    const units = Object.values(r.byProduct as Record<string, number>).reduce((s, n) => s + n, 0);
    return `Returns ${range}: ${units} units came back. ${r.returnRatePercent.toFixed(1)}% of the orders placed in these dates were later returned.`;
  }
  if (tool === "repeatCustomers") return `Repeat customers ${range}: ${r.repeatCustomerRatePercent.toFixed(1)}% of buyers ordered twice or more.`;
  return `Sales ${range}: $${r.revenue.toFixed(2)} revenue from ${r.orders} orders.`;
}

function writeCall(ds: DataStreamWriter, id: string, toolName: string, args: unknown, result: unknown) {
  ds.write(formatDataStreamPart("tool_call", { toolCallId: id, toolName, args }));
  ds.write(formatDataStreamPart("tool_result", { toolCallId: id, result }));
}

const GATEWAY_MODEL = process.env.GATEWAY_CHAT_MODEL ?? "openai/gpt-4o-mini";

function pickModels(oidcToken: string | null) {
  const models = [];
  if (oidcToken) models.push(createOpenRouter({ apiKey: oidcToken, baseURL: "https://ai-gateway.vercel.sh/v1" })(GATEWAY_MODEL));
  models.push(openrouter(process.env.OPENROUTER_CHAT_MODEL ?? "nvidia/nemotron-3.5-super-vl:free"));
  return models;
}

const errors: string[] = [];

async function answerWithModels(ds: DataStreamWriter, messages: any[], oidcToken: string | null) {
  let lastError: unknown;
  for (const model of pickModels(oidcToken)) {
    try {
      return await answerWithModel(ds, messages, model);
    } catch (e) {
      lastError = e;
      errors.push(e instanceof Error ? `${e.message} ${(e as any).responseBody ?? ""}`.slice(0, 300) : String(e));
    }
  }
  throw lastError;
}

async function answerWithModel(ds: DataStreamWriter, messages: any[], model: Parameters<typeof generateText>[0]["model"]) {
  const out = await generateText({
    model,
    system: SYSTEM,
    messages,
    tools: merchantTools,
    maxSteps: 2,
  });
  for (const step of out.steps)
    for (const call of step.toolCalls) {
      const res = step.toolResults.find((t) => t.toolCallId === call.toolCallId);
      writeCall(ds, call.toolCallId, call.toolName, call.args, res?.result);
    }
  ds.write(formatDataStreamPart("text", out.text));
}

async function answerWithRules(ds: DataStreamWriter, question: string) {
  const plan = planQuestion(question);
  if (!plan.tool) return ds.write(formatDataStreamPart("text", `${NO_DATA} (rule-based fallback)`));
  const { tool, ...args } = plan;
  const result = await merchantTools[tool].execute(args as any, { toolCallId: "fallback", messages: [] });
  writeCall(ds, "fallback", tool, args, result);
  ds.write(formatDataStreamPart("text", `${summarize(tool, result, plan.startDate, plan.endDate)} (rule-based fallback)`));
}

export async function POST(req: Request) {
  const { messages } = await req.json();
  const question = String(messages.at(-1)?.content ?? "");
  const oidcToken = req.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN ?? null;
  return createDataStreamResponse({
    execute: async (ds) => {
      try {
        await answerWithModels(ds, messages, oidcToken);
      } catch (e) {
        console.error("model unavailable, using rules", e instanceof Error ? e.message : e);
        await answerWithRules(ds, question);
      }
      if (errors.length) ds.writeMessageAnnotation({ modelErrors: errors.splice(0) });
      ds.write(formatDataStreamPart("finish_message", { finishReason: "stop" }));
    },
  });
}
