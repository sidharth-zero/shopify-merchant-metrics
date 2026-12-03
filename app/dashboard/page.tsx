"use client";

import { useChat } from "ai/react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const EXAMPLES = [
  "Which parkas and puffers had the most returns from Sept 1 through last Sunday?",
  "How many units of each product sold last week?",
  "What share of buyers came back this month?",
];

type Row = { name: string; value: number };
const rows = (o: Record<string, number> = {}): Row[] =>
  Object.entries(o).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}

function BarWithTable({ data }: { data: Row[] }) {
  return (
    <div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="value" fill="#2563eb" />
        </BarChart>
      </ResponsiveContainer>
      <table>
        <tbody>
          {data.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToolChart({ toolName, result }: { toolName: string; result: any }) {
  if (toolName === "returns")
    return (
      <>
        <div className="cards">
          <Card label="Units returned in these dates" value={String(Object.values(result.byProduct as Record<string, number>).reduce((s, n) => s + n, 0))} />
          <Card label="Share of these dates' orders later returned" value={`${result.returnRatePercent.toFixed(1)}%`} />
        </div>
        <BarWithTable data={rows(result.byProduct)} />
      </>
    );
  if (toolName === "repeatCustomers")
    return (
      <>
        <Card label="Repeat customers" value={`${result.repeatCustomerRatePercent.toFixed(1)}%`} />
        {result.byMonth?.length > 1 && (
          <BarWithTable data={result.byMonth.map((m: { month: string; repeatRatePercent: number }) => ({ name: m.month, value: m.repeatRatePercent }))} />
        )}
      </>
    );
  return (
    <>
      <div className="cards">
        <Card label="Revenue" value={`$${result.revenue.toFixed(2)}`} />
        <Card label="Orders" value={String(result.orders)} />
        <Card label="Average order value" value={`$${result.averageOrderValue.toFixed(2)}`} />
      </div>
      <BarWithTable data={rows(result.unitsByProduct)} />
      {result.revenueByWeek && (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={result.revenueByWeek}>
            <XAxis dataKey="week" />
            <YAxis />
            <Tooltip />
            <Line dataKey="revenue" stroke="#16a34a" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </>
  );
}

function Skeleton() {
  return (
    <div className="skeleton" aria-busy="true">
      Drawing your chart…
    </div>
  );
}

export default function Dashboard() {
  const { messages, input, handleInputChange, handleSubmit, append, isLoading } = useChat({ api: "/api/chat", maxSteps: 2 });
  return (
    <main>
      <h1>Merchant dashboard</h1>
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} placeholder="Ask about your sales, returns or repeat buyers" />
        <button type="submit" disabled={isLoading}>
          Ask
        </button>
      </form>
      <div className="chips">
        {EXAMPLES.map((q) => (
          <button key={q} onClick={() => append({ role: "user", content: q })}>
            {q}
          </button>
        ))}
      </div>
      {messages.map((m) => (
        <section key={m.id}>
          {m.role === "user" ? <p className="q">{m.content}</p> : null}
          {m.toolInvocations?.map((t) =>
            t.state === "result" ? (
              <ToolChart key={t.toolCallId} toolName={t.toolName} result={t.result} />
            ) : (
              <Skeleton key={t.toolCallId} />
            ),
          )}
          {m.role === "assistant" && m.content ? <p>{m.content}</p> : null}
        </section>
      ))}
      {isLoading && !messages.some((m) => m.toolInvocations?.length) ? <Skeleton /> : null}
    </main>
  );
}
