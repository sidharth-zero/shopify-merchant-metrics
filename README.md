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
