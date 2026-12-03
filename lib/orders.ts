import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface LineItem {
  orderId: string;
  orderDate: string;
  customerId: string;
  productId: string;
  productTitle: string;
  category: string;
  channel: string;
  quantity: number;
  lineTotal: number;
  returned: boolean;
  returnDate: string | null;
}

export function loadOrders(path = join(process.cwd(), "data", "orders.csv")): LineItem[] {
  const [header, ...lines] = readFileSync(path, "utf8").trim().split("\n").map((l) => l.split(","));
  const col = (name: string) => header.indexOf(name);
  return lines.map((c) => ({
    orderId: c[col("order_id")],
    orderDate: c[col("order_date")],
    customerId: c[col("customer_id")],
    productId: c[col("product_id")],
    productTitle: c[col("product_title")],
    category: c[col("product_category")],
    channel: c[col("sales_channel")],
    quantity: Number(c[col("quantity")]),
    lineTotal: Number(c[col("line_total")]),
    returned: c[col("returned")] === "true",
    returnDate: c[col("return_date")] || null,
  }));
}
