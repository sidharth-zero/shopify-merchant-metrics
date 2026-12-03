import { tool } from "ai";
import { z } from "zod";
import { loadOrders } from "./orders";
import { averageOrderValue, revenueByWeek, orderCount, repeatCustomerRate, returnRate, returnsByProduct, totalRevenue, unitsSoldByProduct } from "./metrics";

const range = z.object({
  startDate: z.string().describe("Exact start date, YYYY-MM-DD, inclusive"),
  endDate: z.string().describe("Exact end date, YYYY-MM-DD, inclusive"),
});

export const merchantTools = {
  returns: tool({
    description:
      "Use when a merchant asks which products came back, were returned or refunded, or had the most returns in a period, e.g. which parkas and puffers had the most returns from Sept 1 through last Sunday. Counts returned units per product by return date.",
    parameters: range,
    execute: async ({ startDate, endDate }) => {
      const items = loadOrders();
      return { byProduct: returnsByProduct(items, startDate, endDate), returnRatePercent: returnRate(items, startDate, endDate) };
    },
  }),
  sales: tool({
    description:
      "Use when a merchant asks how much they sold: revenue, number of orders, average order value or units sold by product in a period, e.g. how many tees sold last week. Do not use for returns or refunds. Filters on order date.",
    parameters: range,
    execute: async ({ startDate, endDate }) => {
      const items = loadOrders();
      return {
        revenue: totalRevenue(items, startDate, endDate),
        orders: orderCount(items, startDate, endDate),
        averageOrderValue: averageOrderValue(items, startDate, endDate),
        unitsByProduct: unitsSoldByProduct(items, startDate, endDate),
        revenueByWeek: revenueByWeek(items, startDate, endDate),
      };
    },
  }),
  repeatCustomers: tool({
    description:
      "Use when a merchant asks how many buyers came back, how loyal customers are, or what share are repeat buyers in a period. A repeat customer has 2 or more separate orders in the range, out of everyone who ordered at least once.",
    parameters: range,
    execute: async ({ startDate, endDate }) => ({ repeatCustomerRatePercent: repeatCustomerRate(loadOrders(), startDate, endDate) }),
  }),
};
