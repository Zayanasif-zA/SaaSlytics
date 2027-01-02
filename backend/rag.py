import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

import pandas as pd
from dotenv import load_dotenv
from langchain_community.embeddings.fastembed import FastEmbedEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_groq import ChatGroq
from langchain_text_splitters import RecursiveCharacterTextSplitter

ROOT = Path(__file__).parent
load_dotenv(ROOT.parent / ".env")

CHAT_MODEL = "openai/gpt-oss-120b"
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

df = pd.read_csv(ROOT.parent / "data" / "saas_sales_clean.csv", parse_dates=["order_date"])


@lru_cache
def store():
    """Load documents, split into chunks, embed and index with FAISS."""
    docs = [
        Document(page_content=p.read_text(encoding="utf-8"), metadata={"source": p.name})
        for p in sorted((ROOT / "knowledge").glob("*.md"))
    ]
    chunks = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=80).split_documents(docs)
    return FAISS.from_documents(chunks, FastEmbedEmbeddings(model_name=EMBED_MODEL))


def top_items(
    group: Literal["product", "country", "customer", "region"],
    metric: Literal["sales", "profit"] = "sales",
    year: int = 0,
    quarter: int = 0,
    latest_quarter: bool = False,
) -> str:
    """Calculate top 5 items by sales or profit. year and quarter 0 mean all data.
    Set latest_quarter for questions about 'this quarter'."""
    d, period = df, "2020-2023"
    if latest_quarter:
        last = df["order_date"].max()
        year, quarter = last.year, last.quarter
    if year:
        d, period = d[d["order_date"].dt.year == year], str(year)
    if quarter:
        d, period = d[d["order_date"].dt.quarter == quarter], f"{period} Q{quarter}"
    top = d.groupby(group)[metric].sum().nlargest(5)
    rows = "; ".join(f"{name}: ${value:,.0f}" for name, value in top.items())
    return f"Top {group} by {metric} ({period}): {rows}"


def ask(question: str) -> dict:
    llm = ChatGroq(model=CHAT_MODEL, temperature=0, api_key=os.getenv("GROQ_API_KEY"))

    # Numbers come from pandas, never from the model
    router = llm.bind_tools([top_items]).invoke(
        "Call top_items only if the question asks for a ranking calculated from sales data. "
        f"Otherwise reply NO.\nQuestion: {question}"
    )
    if router.tool_calls:
        return {"answer": top_items(**router.tool_calls[0]["args"]),
                "sources": ["analytics: saas_sales_clean.csv"]}

    found = store().similarity_search(question, k=4)
    context = "\n\n".join(f"[{d.metadata['source']}]\n{d.page_content}" for d in found)
    reply = llm.invoke(
        "Answer only from the context. If it is not there, say you do not know. "
        f"Do not invent numbers.\n\nContext:\n{context}\n\nQuestion: {question}"
    )
    return {"answer": str(reply.content), "sources": sorted({d.metadata["source"] for d in found})}
