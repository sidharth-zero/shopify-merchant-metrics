import { test } from "node:test";
import assert from "node:assert/strict";
import { planQuestion } from "../lib/fallback";

const cases: [string, string | null, string, string, Record<string, string>?][] = [
  ["sales last 30 days online store only", "sales", "2025-09-27", "2025-10-26", { salesChannel: "Online Store" }],
  ["which jackets came back the most last week", "returns", "2025-10-20", "2025-10-26", { productCategory: "Outerwear" }],
  ["sales and returns on jackets last week", "sales", "2025-10-20", "2025-10-26", { productCategory: "Outerwear" }],
  ["top 5 hoodies in august", "sales", "2025-08-01", "2025-08-31", { productCategory: "Tops" }],
  ["how much did i make since labor day", "sales", "2025-09-01", "2025-10-26"],
  ["how many ppl bought twice in october", "repeatCustomers", "2025-10-01", "2025-10-27"],
  ["top return reasons for jakets in september", "returns", "2025-09-01", "2025-09-30", { productCategory: "Outerwear" }],
  ["refunds been bad lately?", "returns", "2025-09-27", "2025-10-26"],
  ["how many fleece vests do i have left in stock", null, "2025-09-27", "2025-10-26", { productCategory: "Outerwear" }],
  ["Show repeat customers by month since summer", "repeatCustomers", "2025-06-01", "2025-10-26"],
  ["What's my profit margin on hoodies?", null, "2025-09-27", "2025-10-26", { productCategory: "Tops" }],
];

for (const [q, tool, start, end, filters = {}] of cases)
  test(`fallback plans: ${q}`, () => assert.deepEqual(planQuestion(q), { tool, startDate: start, endDate: end, ...filters }));
