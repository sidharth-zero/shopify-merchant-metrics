import type { LineItem } from "./orders";

const inRange = (d: string | null, start: string, end: string) => d !== null && d >= start && d <= end;
const ordered = (items: LineItem[], start: string, end: string) => items.filter((i) => inRange(i.orderDate, start, end));

export const totalRevenue = (items: LineItem[], start: string, end: string) =>
  ordered(items, start, end).reduce((s, i) => s + i.lineTotal, 0);

export const orderCount = (items: LineItem[], start: string, end: string) =>
  new Set(ordered(items, start, end).map((i) => i.orderId)).size;

export const averageOrderValue = (items: LineItem[], start: string, end: string) => {
  const n = orderCount(items, start, end);
  return n === 0 ? 0 : totalRevenue(items, start, end) / n;
};

export function unitsSoldByProduct(items: LineItem[], start: string, end: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of ordered(items, start, end)) out[i.productTitle] = (out[i.productTitle] ?? 0) + i.quantity;
  return out;
}

export function returnsByProduct(items: LineItem[], start: string, end: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of items.filter((x) => x.returned && inRange(x.returnDate, start, end))) out[i.productTitle] = (out[i.productTitle] ?? 0) + i.quantity;
  return out;
}

export const returnRate = (items: LineItem[], start: string, end: string) => {
  const sold = ordered(items, start, end).reduce((s, i) => s + i.quantity, 0);
  const back = ordered(items, start, end).filter((i) => i.returned).reduce((s, i) => s + i.quantity, 0);
  return sold === 0 ? 0 : (back / sold) * 100;
};

export function repeatCustomerRate(items: LineItem[], start: string, end: string): number {
  const orders = new Map<string, Set<string>>();
  for (const i of ordered(items, start, end)) orders.set(i.customerId, (orders.get(i.customerId) ?? new Set()).add(i.orderId));
  const all = orders.size;
  const repeat = [...orders.values()].filter((s) => s.size >= 2).length;
  return all === 0 ? 0 : (repeat / all) * 100;
}

const mondayOf = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
};

export function revenueByWeek(items: LineItem[], start: string, end: string): { week: string; revenue: number }[] {
  const weeks: Record<string, number> = {};
  for (const i of ordered(items, start, end)) weeks[mondayOf(i.orderDate)] = (weeks[mondayOf(i.orderDate)] ?? 0) + i.lineTotal;
  return Object.entries(weeks).sort(([a], [b]) => a.localeCompare(b)).map(([week, revenue]) => ({ week, revenue: Math.round(revenue * 100) / 100 }));
}

export function repeatCustomerRateByMonth(items: LineItem[], start: string, end: string): { month: string; repeatRatePercent: number }[] {
  const months = [...new Set(ordered(items, start, end).map((i) => i.orderDate.slice(0, 7)))].sort();
  return months.map((month) => {
    const from = month + "-01" < start ? start : month + "-01";
    const to = month + "-31" > end ? end : month + "-31";
    return { month, repeatRatePercent: Math.round(repeatCustomerRate(items, from, to) * 10) / 10 };
  });
}
