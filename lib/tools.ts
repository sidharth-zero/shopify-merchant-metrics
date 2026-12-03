import { tool } from "ai";
import { z } from "zod";
import { loadOrders } from "./orders";
import { averageOrderValue, repeatCustomerRateByMonth, revenueByWeek, orderCount, repeatCustomerRate, returnRate, returnsByProduct, totalRevenue, unitsSoldByProduct } from "./metrics";

export const CATEGORIES = ["Outerwear", "Knitwear", "Tops", "Bottoms", "Accessories"] as const;
export const CHANNELS = ["Online Store", "Point of Sale", "Shop app", "Instagram"] as const;

const range = z.object({
  startDate: z.string().describe("Exact start date, YYYY-MM-DD, inclusive"),
  endDate: z.string().describe("Exact end date, YYYY-MM-DD, inclusive"),
  productCategory: z
    .enum(CATEGORIES)
    .optional()
    .describe("Only when the merchant names a product type: jackets, parkas, puffers, coats and vests are Outerwear; sweaters and cardigans are Knitwear; tees and hoodies are Tops; jeans and chinos are Bottoms; beanies, scarves and gloves are Accessories. The store sells no boots or footwear: leave it empty for those and say so"),
  salesChannel: z.enum(CHANNELS).optional().describe("Only when the merchant names one channel, e.g. online store only or POS only"),
});

type Filters = { productCategory?: string; salesChannel?: string };
const filtered = ({ productCategory, salesChannel }: Filters) =>
  loadOrders().filter((i) => (!productCategory || i.category === productCategory) && (!salesChannel || i.channel === salesChannel));

export const merchantTools = {
  returns: tool({
    description:
      "Use when a merchant asks which products came back, were returned or refunded, or had the most returns in a period, e.g. which parkas and puffers had the most returns from Sept 1 through last Sunday. Counts returned units per product by return date.",
    parameters: range,
    execute: async ({ startDate, endDate, ...filters }) => {
      const items = filtered(filters);
      return { filters, byProduct: returnsByProduct(items, startDate, endDate), returnRatePercent: returnRate(items, startDate, endDate) };
    },
  }),
  sales: tool({
    description:
      "Use when a merchant asks how much they sold: revenue, number of orders, average order value or units sold by product in a period, e.g. how many tees sold last week. Do not use for returns or refunds. Filters on order date.",
    parameters: range,
    execute: async ({ startDate, endDate, ...filters }) => {
      const items = filtered(filters);
      return {
        filters,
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
    execute: async ({ startDate, endDate, ...filters }) => {
      const items = filtered(filters);
      return { filters, repeatCustomerRatePercent: repeatCustomerRate(items, startDate, endDate), byMonth: repeatCustomerRateByMonth(items, startDate, endDate) };
    },
  }),
};
