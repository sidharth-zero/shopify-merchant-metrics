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
- Today is fixed at 2025-10-31 (the last date in the data).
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

The system prompt fixes today at 2025-10-31, turns "last week" / "this month" into exact dates, then makes one tool call.

### Setup
1. Create a key at openrouter.ai (Settings > Keys).
2. `cp .env.example .env.local` and set `OPENROUTER_API_KEY` (and `OPENROUTER_MODEL` if you want another free model). `.env.local` is git-ignored; the key is read only on the server.
3. `npm install && npm run dev`, then POST `{ "messages": [{ "role": "user", "content": "Which parkas had the most returns from Sept 1 through last Sunday?" }] }` to `/api/chat`.

Example questions come from `data/report_requests_oct27.csv` (Merchant Question column).

## Dashboard (app/dashboard/page.tsx)
Open /dashboard. Type a question or click an example chip. The page posts to /api/chat with useChat and draws each tool result as a chart (Recharts):
- Returns by product: bar chart plus a table, to compare products side by side with exact counts.
- Units sold by product: bar chart plus a table.
- Revenue over time: line chart, to show the trend by week.
- Orders, average order value, return rate, repeat customer rate: metrics cards, one number for the range.

While a tool call streams, a skeleton card (Drawing your chart...) shows in its place. Data source: data/orders.csv through lib/tools.ts.
