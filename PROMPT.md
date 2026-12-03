# Claude Code prompt used to build this repo

This repo is a merchant analytics backend for a Shopify store. data/orders.csv is the store order history from May to October 2025, one row per line item, with order and return dates.

Create a Next.js TypeScript app. Load data/orders.csv. Write one function per metric (totalRevenue, orderCount, averageOrderValue, returnRate and returnsByProduct, unitsSoldByProduct, repeatCustomerRate), each taking startDate and endDate (inclusive ISO dates).

Add a resolveDates helper with today = 2025-10-31:
- "last week" = the last full Monday to Sunday week before today (2025-10-20 to 2025-10-26).
- "this month" = the 1st of the month to today, never future days.
- Returns filter on return_date, not order_date.

Add unit tests for the date rules and the metrics.

Write a README that explains each metric, its formula and the date rules, then commit and push everything to a new public GitHub repo and give me the link.
