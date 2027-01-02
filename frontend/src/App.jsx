import { useEffect, useState } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function useApi(path) {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch(API + path).then((r) => r.json()).then(setData).catch(console.error);
  }, [path]);
  return data;
}

function Table({ rows }) {
  if (!rows?.length) return <p>No data</p>;
  return (
    <div style={{ maxHeight: 300, overflow: "auto" }}>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead><tr>{Object.keys(rows[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Bars({ data, x }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data || []}>
        <XAxis dataKey={x} interval={0} angle={-35} textAnchor="end" height={100} />
        <YAxis /><Tooltip /><Legend verticalAlign="top" />
        <Bar dataKey="sales" fill="#2563eb" /><Bar dataKey="profit" fill="#16a34a" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Assistant() {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await fetch(`${API}/ask?question=${encodeURIComponent(question)}`);
      if (!r.ok) throw new Error();
      setReply(await r.json());
    } catch {
      setReply({ answer: "Assistant is unavailable. Check the backend terminal.", sources: [] });
    }
    setBusy(false);
  }

  return (
    <>
      <h2>Assistant</h2>
      <form onSubmit={send}>
        <input size="60" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What is profit margin?" />
        <button disabled={busy || !question}>{busy ? "Thinking..." : "Ask"}</button>
      </form>
      {reply && <p>{reply.answer}<br /><small>Sources: {reply.sources.join(", ")}</small></p>}
    </>
  );
}

export default function App() {
  const [start, setStart] = useState("2020-01");
  const [end, setEnd] = useState("2023-12");
  const [q, setQ] = useState("");
  const [product, setProduct] = useState("FinanceHub");

  const kpis = useApi("/kpis");
  const monthly = useApi(`/monthly?start=${start}&end=${end}`);
  const products = useApi("/products");
  const countries = useApi("/countries");
  const customers = useApi("/customers");
  const watch = useApi("/watchlist");
  const tx = useApi(`/transactions?q=${encodeURIComponent(q)}`);
  const pred = useApi(`/predict?product=${encodeURIComponent(product)}`);

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 1100, margin: "auto", padding: 16 }}>
      <h1>SaaSlytics</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {kpis && Object.entries(kpis).map(([k, v]) => (
          <div key={k} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, minWidth: 140 }}>
            <small>{k.replaceAll("_", " ")}</small><h2>{v.toLocaleString()}</h2>
          </div>
        ))}
      </div>

      <h2>Monthly revenue and orders</h2>
      From <input type="month" value={start} onChange={(e) => setStart(e.target.value)} />
      {" "}to <input type="month" value={end} onChange={(e) => setEnd(e.target.value)} />
      {["revenue", "orders"].map((key) => (
        <ResponsiveContainer key={key} width="100%" height={220}>
          <LineChart data={monthly || []}>
            <XAxis dataKey="month" /><YAxis /><Tooltip /><Legend />
            <Line dataKey={key} stroke="#2563eb" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      ))}

      <h2>Products</h2><Bars data={products} x="product" />
      <a href={`${API}/export`}>Download CSV summary</a>
      <h2>Countries (top 12 by sales)</h2><Bars data={countries?.slice(0, 12)} x="country" />
      <h2>Low-performing watchlist (margin under 5%)</h2><Table rows={watch} />

      <h2>Customers</h2>
      <p>Repeat customers: {customers?.filter((c) => c.orders > 1).length} of {customers?.length}</p>
      <Table rows={customers} />

      <h2>Transactions</h2>
      <input placeholder="Search product, customer, country" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table rows={tx} />

      <h2>Revenue estimate</h2>
      <select value={product} onChange={(e) => setProduct(e.target.value)}>
        {products?.map((p) => <option key={p.product}>{p.product}</option>)}
      </select>
      {pred && <p>Estimated sales for {pred.month}: <b>${pred.predicted_sales?.toLocaleString()}</b> (an estimate, not a guarantee)</p>}

      <Assistant />
    </div>
  );
}
