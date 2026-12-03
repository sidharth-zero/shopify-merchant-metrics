import { DEFAULT_RANGE, TODAY, resolveDates } from "./dates";

export type ToolName = "sales" | "returns" | "repeatCustomers";
export interface Plan { tool: ToolName | null; startDate: string; endDate: string }

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const HOLIDAYS: Record<string, string> = { "labor day": "2025-09-01" };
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
  if (/ad spend|\bads?\b|stock|inventory/.test(q)) return null;
  if (/repeat|twice|loyal|came back again/.test(q)) return "repeatCustomers";
  if (/\bsales\b|revenue/.test(q)) return "sales";
  if (/return|came back|refund/.test(q)) return "returns";
  return "sales";
}

export function planQuestion(question: string): Plan {
  const q = question.toLowerCase();
  const { start, end } = pickDates(q);
  return { tool: pickTool(q), startDate: start, endDate: end };
}
