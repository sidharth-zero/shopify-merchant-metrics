import { DEFAULT_RANGE, TODAY, resolveDates } from "./dates";

export type ToolName = "sales" | "returns" | "repeatCustomers";
export interface Plan { tool: ToolName | null; startDate: string; endDate: string; productCategory?: string; salesChannel?: string }

const CATEGORY_WORDS: [RegExp, string][] = [
  [/jacket|jaket|parka|puffer|coat|vest|outerwear/, "Outerwear"],
  [/sweater|cardigan|knit/, "Knitwear"],
  [/\btees?\b|t-shirt|hoodie|tops?\b/, "Tops"],
  [/jeans|chino|pants|bottoms/, "Bottoms"],
  [/beanie|scarf|scarves|glove|accessor/, "Accessories"],
];
const CHANNEL_WORDS: [RegExp, string][] = [
  [/online store only|online only/, "Online Store"],
  [/\bpos only|point of sale only/, "Point of Sale"],
];
const firstMatch = (q: string, words: [RegExp, string][]) => words.find(([re]) => re.test(q))?.[1];

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const HOLIDAYS: Record<string, string> = { "labor day": "2025-09-01", summer: "2025-06-01" };
const year = TODAY.slice(0, 4);

function monthRange(i: number) {
  const start = `${year}-${String(i + 1).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(Number(year), i + 1, 0)).toISOString().slice(0, 10);
  return { start, end: last < TODAY ? last : TODAY };
}

export function pickDates(q: string) {
  const iso = q.match(/\d{4}-\d{2}-\d{2}/g);
  if (iso?.length === 2) return { start: iso[0], end: iso[1] };
  if (/last (full )?week|past week/.test(q)) return resolveDates("last week");
  if (/this month|month to date/.test(q)) return resolveDates("this month");
  const holiday = Object.keys(HOLIDAYS).find((h) => q.includes(`since ${h}`));
  if (holiday) return { start: HOLIDAYS[holiday], end: DEFAULT_RANGE.end };
  const month = MONTHS.findIndex((m) => new RegExp(`\\b${m}\\b`).test(q));
  if (month >= 0) return monthRange(month);
  return DEFAULT_RANGE;
}

export function pickTool(q: string): ToolName | null {
  if (/ad spend|\bads?\b|stock|inventory|profit|margin|\bcosts?\b/.test(q)) return null;
  if (/repeat|twice|loyal|came back again/.test(q)) return "repeatCustomers";
  if (/\bsales\b|revenue/.test(q)) return "sales";
  if (/return|came back|refund/.test(q)) return "returns";
  return "sales";
}

export function planQuestion(question: string): Plan {
  const q = question.toLowerCase();
  const { start, end } = pickDates(q);
  const plan: Plan = { tool: pickTool(q), startDate: start, endDate: end };
  const productCategory = firstMatch(q, CATEGORY_WORDS);
  const salesChannel = firstMatch(q, CHANNEL_WORDS);
  if (productCategory) plan.productCategory = productCategory;
  if (salesChannel) plan.salesChannel = salesChannel;
  return plan;
}
