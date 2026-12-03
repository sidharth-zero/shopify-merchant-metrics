import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { loadOrders } from "../lib/orders";
import { resolveDates } from "../lib/dates";
import { orderCount, totalRevenue, repeatCustomerRate, revenueByWeek, returnRate } from "../lib/metrics";

const items = loadOrders(join(__dirname, "..", "data", "orders.csv"));

test("last week is the Monday to Sunday before today", () => {
  assert.deepEqual(resolveDates("last week"), { start: "2025-10-20", end: "2025-10-26" });
});

test("this month ends today", () => {
  assert.deepEqual(resolveDates("this month"), { start: "2025-10-01", end: "2025-10-27" });
});

test("metrics read every row", () => {
  assert.ok(items.length > 0);
  assert.ok(orderCount(items, "2025-05-01", "2025-10-31") > 0);
  assert.ok(totalRevenue(items, "2025-05-01", "2025-10-31") > 0);
  assert.ok(repeatCustomerRate(items, "2025-05-01", "2025-10-31") >= 0);
});

test("revenueByWeek sums to total revenue", () => {
  const items = loadOrders();
  const weeks = revenueByWeek(items, "2025-09-27", "2025-10-26");
  const sum = weeks.reduce((s, w) => s + w.revenue, 0);
  assert.ok(Math.abs(sum - totalRevenue(items, "2025-09-27", "2025-10-26")) < 0.05);
});

test("returnRate never passes 100%", () => {
  const items = loadOrders();
  for (const [s, e] of [["2025-10-20", "2025-10-26"], ["2025-09-27", "2025-10-26"], ["2025-05-01", "2025-10-27"]]) {
    const r = returnRate(items, s, e);
    assert.ok(r >= 0 && r <= 100, `${s}..${e} gave ${r}`);
  }
});
