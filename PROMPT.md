# Claude Code prompt used to build this repo

This repo is a merchant analytics backend for a Shopify store. data/orders.csv is the store order history from May to October 2025, one row per line item, with order and return dates.

Create a Next.js TypeScript app. Load data/orders.csv. Write one function per metric (totalRevenue, orderCount, averageOrderValue, returnRate and returnsByProduct, unitsSoldByProduct, repeatCustomerRate), each taking startDate and endDate (inclusive ISO dates).

Add a resolveDates helper with today = 2025-10-31:
- "last week" = the last full Monday to Sunday week before today (2025-10-20 to 2025-10-26).
- "this month" = the 1st of the month to today, never future days.
- Returns filter on return_date, not order_date.

Add unit tests for the date rules and the metrics.

Write a README that explains each metric, its formula and the date rules, then commit and push everything to a new public GitHub repo and give me the link.

## Stage 2 prompt (chat route)
In the shopify-merchant-metrics Next.js repo, add app/api/chat/route.ts using the Vercel AI SDK streamText with the OpenRouter provider. Read OPENROUTER_API_KEY and OPENROUTER_CHAT_MODEL from env on the server only. Register three tools (returns, sales, repeatCustomers) with merchant-worded descriptions and zod inputs startDate and endDate. The system prompt says today is 2025-10-31 and turns phrases like "last week" into exact dates before one tool call. Stream the answer back. Add .env.example, update the README with setup and example questions, put this prompt in PROMPT.md, commit and push to the public GitHub repo.

## Stage 3 prompt (dashboard)
Build app/dashboard/page.tsx with useChat from the Vercel AI SDK posting to /api/chat. Give the merchant a text input with a send button and three example question chips from data/report_requests_oct27.csv. For each tool result, render its chart with Recharts: returns and units by product as a bar chart with a table under it, revenue over time as a line chart, single numbers as metrics cards. While a tool call is streaming, show a skeleton loading card. The data source is data/orders.csv through lib/tools.ts. Update README and PROMPT.md, commit and push to the public repo.
