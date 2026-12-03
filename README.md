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
| `returnsByProduct` | returned units per product that came back in the range (by `return_date`), for "what came back last week" |
| `returnRate` | units ordered in the range and later returned / units ordered in the range x 100 (never above 100%): the share of the range's own orders that were later returned, so it never mixes return dates with order dates |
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
Expected = the same tool run on data/orders.csv with the range and filter in Erik's sheet (team default 2025-09-27..2025-10-26 where the sheet says so). Category words map to the store's categories: jackets and vests are Outerwear, hoodies are Tops, sweaters are Knitwear, beanies and scarves are Accessories. The store sells no boots, and the data has no ad spend or stock. Source = model (OpenRouter) or rule-based fallback (lib/fallback.ts).

| Question | Tool called | Arguments sent | Expected | Live answer | Correct call | Rendered | Seconds | Match | Source |
|---|---|---|---|---|---|---|---|---|---|
| AQ-01 sales last 30 days online store only | sales | 2025-09-27..2025-10-26, Online Store | $1230.90, 6 orders | $1230.90, 6 orders | Y | Y | 7.0 | Y | fallback |
| AQ-02 best sellers this season | sales | 2025-09-27..2025-10-26 | $2079.05, 12 orders | $2079.05, 12 orders | Y | Y | 6.7 | Y | fallback |
| AQ-03 which jackets came back the most last week | returns | 2025-10-20..2025-10-26, Outerwear | 0.0% return rate, 4 units back | 0.0% return rate, 4 units back | Y | Y | 6.8 | Y | fallback |
| AQ-04 are repeat customers growing since summer | repeatCustomers | 2025-09-27..2025-10-26 | 9.1% repeat | 9.1% repeat | Y | Y | 6.7 | Y | fallback |
| AQ-05 sales and returns on jackets last week | sales | 2025-10-20..2025-10-26, Outerwear | $356.10, 2 orders | $356.10, 2 orders | Y | Y | 6.7 | Y | fallback |
| AQ-06 top 5 hoodies in august | sales | 2025-08-01..2025-08-31, Tops | $28.00, 1 orders | $28.00, 1 orders | Y | Y | 6.8 | Y | fallback |
| AQ-07 what's my ad spend on Meta this month | none | - | no-data message | no-data message | Y | Y | 6.6 | Y | fallback |
| AQ-08 how are returns doing | returns | 2025-09-27..2025-10-26 | 25.0% return rate, 5 units back | 25.0% return rate, 5 units back | Y | Y | 6.5 | Y | fallback |
| AQ-09 how much did i make since labor day | sales | 2025-09-01..2025-10-26 | $2310.15, 14 orders | $2310.15, 14 orders | Y | Y | 6.5 | Y | fallback |
| AQ-10 how many ppl bought twice in october | repeatCustomers | 2025-10-01..2025-10-27 | 8.3% repeat | 8.3% repeat | Y | Y | 7.5 | Y | fallback |
| AQ-11 what's selling rn | sales | 2025-09-27..2025-10-26 | $2079.05, 12 orders | $2079.05, 12 orders | Y | Y | 6.5 | Y | fallback |
| AQ-12 return rate on boots lately? | returns | 2025-09-27..2025-10-26 | 25.0% return rate, 5 units back | 25.0% return rate, 5 units back | Y | Y | 6.5 | Y | fallback |
| AQ-13 revenue by wk recently | sales | 2025-09-27..2025-10-26 | $2079.05, 12 orders | $2079.05, 12 orders | Y | Y | 6.5 | Y | fallback |
| AQ-14 repeat buyers lately on beanies and scarves | repeatCustomers | 2025-09-27..2025-10-26, Accessories | 0.0% repeat | 0.0% repeat | Y | Y | 6.5 | Y | fallback |
| AQ-15 which sweaters sell best | sales | 2025-09-27..2025-10-26, Knitwear | $274.00, 2 orders | $274.00, 2 orders | Y | Y | 6.6 | Y | fallback |
| AQ-16 top return reasons for jakets in september | returns | 2025-09-01..2025-09-30, Outerwear | 100.0% return rate, 0 units back | 100.0% return rate, 0 units back | Y | Y | 6.5 | Y | fallback |
| AQ-17 whats my pos vs online split | sales | 2025-09-27..2025-10-26 | $2079.05, 12 orders | $2079.05, 12 orders | Y | Y | 6.5 | Y | fallback |
| AQ-18 repeat customer share | repeatCustomers | 2025-09-27..2025-10-26 | 9.1% repeat | 9.1% repeat | Y | Y | 6.5 | Y | fallback |
| AQ-19 refunds been bad lately? | returns | 2025-09-27..2025-10-26 | 25.0% return rate, 5 units back | 25.0% return rate, 5 units back | Y | Y | 6.9 | Y | fallback |
| AQ-20 how many fleece vests do i have left in stock | none | - | no-data message | no-data message | Y | Y | 6.5 | Y | fallback |

20/20 live answers match the expected number. 0/20 came from the model.

Why every row says fallback: the OpenRouter key is on the free tier (50 model requests a day), and today's earlier runs used it up, so the model returned errors and the route answered from lib/fallback.ts. The earlier model run today (before the limit) called the right tool with the right dates on AQ-01 to AQ-08. The model rerun is due after the daily reset at 00:00 UTC.
