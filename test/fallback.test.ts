import { test } from "node:test";
import assert from "node:assert/strict";
import { planQuestion } from "../lib/fallback";

const cases: [string, string | null, string, string][] = [
  ["sales last 30 days online store only", "sales", "2025-09-27", "2025-10-26"],
  ["which jackets came back the most last week", "returns", "2025-10-20", "2025-10-26"],
  ["sales and returns on jackets last week", "sales", "2025-10-20", "2025-10-26"],
  ["top 5 hoodies in august", "sales", "2025-08-01", "2025-08-31"],
  ["how much did i make since labor day", "sales", "2025-09-01", "2025-10-26"],
  ["how many ppl bought twice in october", "repeatCustomers", "2025-10-01", "2025-10-27"],
  ["top return reasons for jakets in september", "returns", "2025-09-01", "2025-09-30"],
  ["refunds been bad lately?", "returns", "2025-09-27", "2025-10-26"],
  ["how many fleece vests do i have left in stock", null, "2025-09-27", "2025-10-26"],
];

for (const [q, tool, start, end] of cases)
  test(`fallback plans: ${q}`, () => assert.deepEqual(planQuestion(q), { tool, startDate: start, endDate: end }));
