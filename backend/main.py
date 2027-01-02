from pathlib import Path
import os
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="SaaSlytics API")
origins = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"]
)
ROOT = Path(__file__).parent
df = pd.read_csv(ROOT.parent / "data" / "saas_sales_clean.csv")
saved = joblib.load(ROOT / "model.joblib")


def records(t):
    return t.round(2).reset_index().to_dict(orient="records")


def summary(col):
    t = df.groupby(col).agg(sales=("sales", "sum"), profit=("profit", "sum"), quantity=("quantity", "sum"))
    t["margin"] = t["profit"] / t["sales"] * 100
    return t.sort_values("sales", ascending=False)


@app.get("/kpis")
def kpis():
    sales, orders = float(df["sales"].sum()), int(df["order_id"].nunique())
    return {"revenue": round(sales, 2), "profit": round(float(df["profit"].sum()), 2),
            "orders": orders, "units": int(df["quantity"].sum()),
            "avg_order_value": round(sales / orders, 2),
            "customers": int(df["customer_id"].nunique())}


@app.get("/monthly")
def monthly(start: str = "2020-01", end: str = "2023-12"):
    d = df[df["month"].between(start, end)]
    return records(d.groupby("month").agg(revenue=("sales", "sum"), orders=("order_id", "nunique")))


@app.get("/products")
def products():
    return records(summary("product"))


@app.get("/countries")
def countries():
    return records(summary("country"))


@app.get("/customers")
def customers():
    c = df.groupby("customer").agg(orders=("order_id", "nunique"), sales=("sales", "sum"), profit=("profit", "sum"))
    c["avg_order_value"] = c["sales"] / c["orders"]
    return records(c.sort_values("sales", ascending=False))


@app.get("/transactions")
def transactions(q: str = "", limit: int = 50):
    d = df
    if q:
        text = d["product"] + " " + d["customer"] + " " + d["country"]
        d = d[text.str.contains(q, case=False, regex=False)]
    cols = ["order_id", "order_date", "customer", "country", "product", "sales", "discount", "profit"]
    return d[cols].head(limit).to_dict(orient="records")


@app.get("/watchlist")
def watchlist():
    t = summary("product")
    return records(t[t["margin"] < 5])


@app.get("/export")
def export():
    return Response(summary("product").round(2).to_csv(), media_type="text/csv",
                    headers={"Content-Disposition": "attachment; filename=product_summary.csv"})


@app.get("/predict")
def predict(product: str):
    table = df.pivot_table(index="month", columns="product", values="sales", aggfunc="sum", fill_value=0)
    if product not in table.columns:
        raise HTTPException(status_code=404, detail="Product not found")
    h = table[product]
    nxt = pd.Period(h.index[-1], freq="M") + 1
    row = pd.DataFrame([{"product": product, "last_month": h.iloc[-1], "two_months_ago": h.iloc[-2],
                         "avg_3_months": h.iloc[-3:].mean(), "month_number": nxt.month}])
    X = pd.get_dummies(row, columns=["product", "month_number"]).reindex(columns=saved["columns"], fill_value=0)
    value = max(float(saved["model"].predict(X)[0]), 0)
    return {"product": product, "month": str(nxt), "predicted_sales": round(value, 2)}


@app.get("/ask")
def assistant(question: str):
    try:
        from rag import ask  # imported here so that any RAG error is shown in the answer
        return ask(question)
    except Exception as e:
        return {"answer": f"Error: {type(e).__name__}: {e}", "sources": []}
