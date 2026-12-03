import { loadOrders } from "../lib/orders";
import { resolveDates } from "../lib/dates";
import { averageOrderValue, orderCount, repeatCustomerRate, returnRate, totalRevenue } from "../lib/metrics";

export default function Page() {
  const items = loadOrders();
  const { start, end } = resolveDates("this month");
  return (
    <main>
      <h1>Merchant metrics, {start} to {end}</h1>
      <ul>
        <li>Revenue: ${totalRevenue(items, start, end).toFixed(2)}</li>
        <li>Orders: {orderCount(items, start, end)}</li>
        <li>Average order value: ${averageOrderValue(items, start, end).toFixed(2)}</li>
        <li>Return rate: {returnRate(items, start, end).toFixed(1)}%</li>
        <li>Repeat customer rate: {repeatCustomerRate(items, start, end).toFixed(1)}%</li>
      </ul>
    </main>
  );
}
