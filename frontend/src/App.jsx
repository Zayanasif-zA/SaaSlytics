
import { useEffect, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import "./App.css";

const API = import.meta.env.DEV ? "http://127.0.0.1:8001" : "";

const TABS = [
  { name: "Overview", icon: "◫" },
  { name: "Products", icon: "▦" },
  { name: "Customers", icon: "♙" },
  { name: "Transactions", icon: "▤" },
  { name: "Forecast", icon: "↗" },
  { name: "Assistant", icon: "✦" }
];

const money = (v) =>
  (v < 0 ? "-$" : "$") + Math.abs(Math.round(v)).toLocaleString();

const short = (v) =>
  Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}K` : v;

const label = (k) =>
  k.replaceAll("_", " ").replace(/^\w/, c => c.toUpperCase());

const isMoney = (k) =>
  ["revenue", "profit", "sales", "avg_order_value"].includes(k);

const show = (k, v) =>
  isMoney(k) ? money(v) :
  k === "margin" ? `${v}%` :
  k === "discount" ? `${Math.round(v * 100)}%` : v;

function useApi(path) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let live = true;

    fetch(API + path)
      .then(r => {
        if (!r.ok) throw new Error(`API error: ${r.status}`);
        return r.json();
      })
      .then(d => {
        if (live) setData(d);
      })
      .catch(console.error);

    return () => { live = false; };
  }, [path]);

  return data;
}

function Card({ title, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <h3>{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Table({ rows }) {
  if (!rows) return <p className="loading">Loading data...</p>;
  if (!rows.length) return <p className="loading">No records found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {Object.keys(rows[0]).map(k => (
              <th key={k}>{label(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {Object.entries(r).map(([k, v]) => (
                <td key={k}>{show(k, v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bars({ data, x }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data || []} margin={{ top: 15, right: 10, left: 5, bottom: 55 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7" />
          <XAxis
            dataKey={x}
            interval={0}
            angle={-30}
            textAnchor="end"
            height={90}
            fontSize={11}
            tick={{ fill: "#64748b" }}
          />
          <YAxis tickFormatter={short} tick={{ fill: "#64748b" }} fontSize={11} />
          <Tooltip formatter={money} />
          <Legend verticalAlign="top" />
          <Bar name="Sales" dataKey="sales" fill="#3478f6" radius={[5, 5, 0, 0]} />
          <Bar name="Profit" dataKey="profit" fill="#16b8a6" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Overview() {
  const [start, setStart] = useState("2020-01");
  const [end, setEnd] = useState("2023-12");

  const kpis = useApi("/kpis");
  const monthly = useApi(`/monthly?start=${start}&end=${end}`);

  const icons = ["◈", "↗", "▤", "♙", "◉", "▣"];

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Business Overview</h2>
          <p>Monitor your SaaS business performance and key metrics.</p>
        </div>
        <span className="live-tag"><span /> Live Analytics</span>
      </div>

      <div className="kpi-grid">
        {kpis ? Object.entries(kpis).map(([k, v], i) => (
          <div className="kpi-card" key={k}>
            <div className="kpi-top">
              <span>{label(k)}</span>
              <div className="kpi-icon">{icons[i % icons.length]}</div>
            </div>
            <strong>{isMoney(k) ? money(v) : v.toLocaleString()}</strong>
            <small>Business performance</small>
          </div>
        )) : <div className="loading">Loading KPIs...</div>}
      </div>

      <Card title="Analytics date range" className="filter-panel">
        <div className="date-filters">
          <label>From <input type="month" value={start} onChange={e => setStart(e.target.value)} /></label>
          <label>To <input type="month" value={end} onChange={e => setEnd(e.target.value)} /></label>
        </div>
      </Card>

      <div className="two-column">
        {["revenue", "orders"].map(key => (
          <Card key={key} title={`Monthly ${key}`}>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthly || []}>
                <defs>
                  <linearGradient id={`gradient-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3478f6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3478f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7" />
                <XAxis dataKey="month" fontSize={11} tick={{ fill: "#64748b" }} />
                <YAxis tickFormatter={short} fontSize={11} tick={{ fill: "#64748b" }} />
                <Tooltip formatter={v => key === "revenue" ? money(v) : v} />
                <Area
                  type="monotone"
                  dataKey={key}
                  stroke="#3478f6"
                  strokeWidth={3}
                  fill={`url(#gradient-${key})`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        ))}
      </div>
    </>
  );
}

function Products() {
  const products = useApi("/products");
  const countries = useApi("/countries");
  const watch = useApi("/watchlist");

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Products & Markets</h2>
          <p>Explore product performance and geographical sales.</p>
        </div>
      </div>

      <Card title="Sales and profit by product">
        <Bars data={products} x="product" />
        <a className="primary-btn" href={`${API}/export`}>↓ Download CSV Summary</a>
      </Card>

      <Card title="Top 12 countries by sales">
        <Bars data={countries?.slice(0, 12)} x="country" />
      </Card>

      <Card title="Product Watchlist">
        <p className="subtext">Products with profit margin under 5%</p>
        <Table rows={watch} />
      </Card>
    </>
  );
}

function Customers() {
  const rows = useApi("/customers");

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Customer Intelligence</h2>
          <p>Understand customer purchasing behavior and retention.</p>
        </div>
      </div>

      <Card title="Customer purchase analysis">
        {rows && (
          <div className="info-banner">
            Repeat customers: <strong>{rows.filter(c => c.orders > 1).length}</strong>
            &nbsp; of &nbsp; {rows.length}
          </div>
        )}
        <Table rows={rows} />
      </Card>
    </>
  );
}

function Transactions() {
  const [q, setQ] = useState("");
  const rows = useApi(`/transactions?q=${encodeURIComponent(q)}`);

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Transactions</h2>
          <p>Search and explore your business transaction records.</p>
        </div>
      </div>

      <Card title="Transaction Records">
        <input
          className="search-input"
          placeholder="Search product, customer or country..."
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <Table rows={rows} />
      </Card>
    </>
  );
}

function Forecast() {
  const [product, setProduct] = useState("FinanceHub");
  const products = useApi("/products");
  const pred = useApi(`/predict?product=${encodeURIComponent(product)}`);

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Revenue Forecast</h2>
          <p>Explore estimated future product revenue using machine learning.</p>
        </div>
      </div>

      <Card title="Next month revenue estimate">
        <label className="field-label">Select product</label>
        <select value={product} onChange={e => setProduct(e.target.value)}>
          {products?.map(p => <option key={p.product}>{p.product}</option>)}
        </select>

        {pred && (
          <div className="forecast-result">
            <span>Estimated sales for {pred.month}</span>
            <strong>{money(pred.predicted_sales)}</strong>
            <p>Linear Regression estimate. Actual sales may differ, so use this as a guide.</p>
          </div>
        )}
      </Card>
    </>
  );
}

function Assistant() {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    if (!question.trim()) return;

    setBusy(true);
    setReply(null);

    try {
      const r = await fetch(`${API}/ask?question=${encodeURIComponent(question)}`);
      if (!r.ok) throw new Error(`API error: ${r.status}`);
      setReply(await r.json());
    } catch {
      setReply({
        answer: "The assistant is unavailable right now. Please check the backend.",
        sources: []
      });
    }

    setBusy(false);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>AI Business Assistant</h2>
          <p>Ask questions about your business data and knowledge base.</p>
        </div>
        <span className="ai-tag">✦ AI Powered</span>
      </div>

      <Card title="Ask SaaSlytics">
        <div className="assistant-intro">
          <div className="assistant-icon">✦</div>
          <div>
            <strong>Your business intelligence assistant</strong>
            <p>Ask about profit margins, sales performance, products and more.</p>
          </div>
        </div>

        <form className="assistant-form" onSubmit={send}>
          <input
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="Ask a question about your business..."
          />
          <button className="primary-btn" disabled={busy || !question.trim()}>
            {busy ? "Thinking..." : "Ask  →"}
          </button>
        </form>

        {busy && <p className="loading">Analyzing your question...</p>}

        {reply && (
          <div className="assistant-reply">
            <span className="reply-label">ASSISTANT RESPONSE</span>
            <p>{reply.answer.replaceAll("**", "")}</p>
            <small>Sources: {reply.sources.join(", ") || "No sources returned"}</small>
          </div>
        )}
      </Card>
    </>
  );
}

export default function App() {
  const [tab, setTab] = useState("Overview");
  const pages = { Overview, Products, Customers, Transactions, Forecast, Assistant };
  const Page = pages[tab];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <h1>SaaS<span>lytics</span></h1>
            <small>BUSINESS INTELLIGENCE</small>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="side-nav">
          {TABS.map(t => (
            <button
              key={t.name}
              className={tab === t.name ? "active" : ""}
              onClick={() => setTab(t.name)}
            >
              <span className="nav-icon">{t.icon}</span>
              {t.name}
              {t.name === "Assistant" && <span className="nav-new">AI</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon">✦</div>
            <strong>Business Insights</strong>
            <p>Turn your data into smarter decisions.</p>
          </div>
          <small>SAASLYTICS · ANALYTICS PLATFORM</small>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {tab}</div>
          <div className="topbar-right">
            <span className="status-dot" />
            <span>System Online</span>
            <div className="profile">S</div>
          </div>
        </header>

        <main className="content">
          <Page />
          <footer className="footer">
            © 2027 SaaSlytics · AI-Powered SaaS Business Intelligence
          </footer>
        </main>
      </div>
    </div>
  );
}

