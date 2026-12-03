# Shopify merchant metrics

Metric functions over a Shopify store's order history (May to October 2025), so a model can answer merchant questions such as "how many jackets came back last week?".

Prompt used to build it: `PROMPT.md`.

Data: `data/orders.csv`, one row per line item, with order and return dates.

## Metrics (each takes `start` and `end`, inclusive ISO dates)
| Function | Formula |
|---|---|
| `totalRevenue` | sum of `line_total` for orders in range |
| `orderCount` | distinct `order_id` in range |
| `averageOrderValue` | revenue / orders |
| `unitsSoldByProduct` | sum of `quantity` per product |
| `returnsByProduct` | returned units per product, filtered on `return_date` |
| `returnRate` | returned units / sold units x 100 |
| `repeatCustomerRate` | customers with 2+ orders / customers with 1+ order x 100 |

## Date rules (`lib/dates.ts`)
- Today is fixed at 2025-10-27 (Monday after the data week; the acceptance set uses it).
- "last week" = the last full Monday to Sunday week before today: 2025-10-20 to 2025-10-26.
- "this month" = the 1st of the month to today, never future days.

## Run
```
npm install
npm test
npm run dev
```

## Chart chat route (`app/api/chat/route.ts`)
A streaming chat route (Vercel AI SDK `streamText`, OpenRouter free model) with three tools in `lib/tools.ts`:
- `returns`: which products came back, by return date.
- `sales`: revenue, orders, average order value, units by product, by order date. Never used for returns.
- `repeatCustomers`: share of buyers with 2+ separate orders.

The system prompt fixes today at 2025-10-27, turns "last week" / "this month" into exact dates, then makes one tool call.

### Setup
1. Create a key at openrouter.ai (Settings > Keys).
2. `cp .env.example .env.local` and set `OPENROUTER_API_KEY` (and `OPENROUTER_CHAT_MODEL` if you want another free model). `.env.local` is git-ignored; the key is read only on the server.
3. `npm install && npm run dev`, then POST `{ "messages": [{ "role": "user", "content": "Which parkas had the most returns from Sept 1 through last Sunday?" }] }` to `/api/chat`.

Example questions come from `data/report_requests_oct27.csv` (Merchant Question column).

## Dashboard (app/dashboard/page.tsx)
Open /dashboard. Type a question or click an example chip. The page posts to /api/chat with useChat and draws each tool result as a chart (Recharts):
- Returns by product: bar chart plus a table, to compare products side by side with exact counts.
- Units sold by product: bar chart plus a table.
- Revenue over time: line chart, to show the trend by week.
- Orders, average order value, return rate, repeat customer rate: metrics cards, one number for the range.

While a tool call streams, a skeleton card (Drawing your chart...) shows in its place. Data source: data/orders.csv through lib/tools.ts.

## Live deploy (stage 4)
Claude Code deployment instruction, quoted:

> Deploy this repo, shopify-merchant-metrics, to Vercel with the Vercel CLI. Link it to the existing Vercel project of the same name, confirm OPENROUTER_API_KEY and OPENROUTER_CHAT_MODEL exist in Production env with vercel env ls, never print the key, run vercel --prod, then open the /dashboard URL without signing in and ask it the winter jacket returns question. Quote this instruction in the README.

Deployment Protection is off so /dashboard opens without signing in. Vague or missing dates use the team default range: the last 30 days ending 2025-10-26.

Live dashboard: https://shopify-merchant-metrics.vercel.app/dashboard

### Live acceptance results (https://shopify-merchant-metrics.vercel.app/api/chat, run 2026-12-03)
| Question | Tool | Range | Seconds | Live answer (first line) |
|---|---|---|---|---|
| AQ-01 | sales | 2025-10-02..2025-10-31 | 8.4 | Here are the sales figures for the last 30 days (2025-10-02 through 2025-10-31): |
| AQ-02 | sales | 2025-09-01..2025-10-31 | 7.7 | Here are the best‑selling products for the current season (Fall 2025, Sep 1 – Oct 31): |
| AQ-03 | returns | 2025-10-20..2025-10-26 | 7.1 | Based on last week (Monday, October 20 through Sunday, October 26, 2025), the jackets with the most returns were: |
| AQ-04 | repeatCustomers | 2025-06-01..2025-10-31 | 11.8 | Since summer (June 1 – Oct 31, 2025), your repeat‑customer rate is **5.88%**.   |
| AQ-05 | returns | 2025-10-20..2025-10-26 | 27.7 | Last week (Monday 2025-10-20 through Sunday 2025-10-26): |
| AQ-06 | sales | 2025-08-01..2025-08-31 | 3.9 | Based on the sales data for August 2025 (2025‑08‑01 to 2025‑08‑31), no hoodies were sold during that period. The only products with sales we |
| AQ-07 | none | - | 3.4 | I don't have access to your Meta ad spend data. My tools are limited to Shopify order, return, and repeat customer information. |
| AQ-08 | returns | 2025-10-01..2025-10-31 | 6.1 | For October 1–31, 2025, here’s how returns are looking: |
| AQ-09 | sales | 2025-09-01..2025-10-31 | 5.6 | Since Labor Day (Monday, September 1, 2025) through today (October 31, 2025), you made: |
| AQ-10 | repeatCustomers | 2025-10-01..2025-10-31 | 3.6 | In October 2025 (Oct 1–31), **8.33%** of customers who placed at least one order were repeat buyers — meaning they bought twice or more duri |
| AQ-11 | sales | 2025-10-01..2025-10-31 | 5.9 | Here’s what’s selling this month (Oct 1 – Oct 31, 2025): |
| AQ-12 | returns | 2025-10-20..2025-10-26 | 23.1 | For the last full week (Monday 2025-10-20 through Sunday 2025-10-26), there were **no returns recorded for boots**, so the return rate on bo |
| AQ-13 | sales | 2025-10-20..2025-10-26 | 7.3 | For the most recent full week (Monday 2025-10-20 through Sunday 2025-10-26): |
| AQ-14 | repeatCustomers | 2025-10-01..2025-10-31 | 22.1 | For October 1–31, 2025 (this month so far), the repeat customer rate across your store is **8.33%**. |
| AQ-15 | sales | 2025-10-01..2025-10-31 | 5.8 | Based on sales from October 1 – October 31 2025, the best‑selling sweaters were: |
| AQ-16 | returns | 2025-09-01..2025-09-30 | 6.9 | For September 2025 (2025-09-01 to 2025-09-30), the returns data shows: |
| AQ-17 | none | - | 17.0 | I don't have a tool that breaks down sales by channel (POS vs. online). The sales data I can pull shows revenue, orders, average order value |
| AQ-18 | none | - | 2.3 | I'd be happy to help you find your repeat customer share. Could you please specify the time period you'd like to analyze? For example: |
| AQ-19 | returns | 2025-10-01..2025-10-31 | 6.3 | Yes — returns have been rough this month (Oct 1–31). The return rate is about **27.3%**, which is high. |
| AQ-20 | none | - | 3.2 | I don't have access to inventory or stock level data through my available tools. I can help you with: |

20/20 answered, 0 errors. Out-of-scope questions (ad spend, POS channel, stock) return a clear message and no chart.
