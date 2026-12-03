export const TODAY = "2025-10-27";

export interface DateRange { start: string; end: string }

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export function resolveDates(phrase: "last week" | "this month", today = TODAY): DateRange {
  const t = new Date(`${today}T00:00:00Z`);
  if (phrase === "this month") return { start: `${today.slice(0, 7)}-01`, end: today };
  const sinceMonday = (t.getUTCDay() + 6) % 7;
  const thisMonday = addDays(t, -sinceMonday);
  return { start: iso(addDays(thisMonday, -7)), end: iso(addDays(thisMonday, -1)) };
}

export const DEFAULT_RANGE: DateRange = { start: "2025-09-27", end: "2025-10-26" };
