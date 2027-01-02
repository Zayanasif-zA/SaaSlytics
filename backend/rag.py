
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

import pandas as pd
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

ROOT = Path(__file__).parent
load_dotenv(ROOT.parent / ".env")

CHAT_MODEL = "openai/gpt-oss-120b"
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

df = pd.read_csv(
    ROOT.parent / "data" / "saas_sales_clean.csv",
    parse_dates=["order_date"]
)


@lru_cache
def store():
    docs = [
        Document(
            page_content=p.read_text(encoding="utf-8"),
            metadata={"source": p.name}
        )
        for p in sorted((ROOT / "knowledge").glob("*.md"))
    ]

    chunks = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=80
    ).split_documents(docs)

    embeddings = HuggingFaceEmbeddings(
        model_name=EMBED_MODEL
    )

    return FAISS.from_documents(chunks, embeddings)


def top_items(
    group: Literal["product", "country", "customer", "region"],
    metric: Literal["sales", "profit"] = "sales",
    year: int = 0,
    quarter: int = 0,
    latest_quarter: bool = False
) -> str:

    d, period = df, "2020-2023"

    if latest_quarter:
        last = df["order_date"].max()
        year, quarter = last.year, last.quarter

    if year:
        d = d[d["order_date"].dt.year == year]
        period = str(year)

    if quarter:
        d = d[d["order_date"].dt.quarter == quarter]
        period = f"{period} Q{quarter}"

    top = d.groupby(group)[metric].sum().nlargest(5)

    rows = "; ".join(
        f"{name}: ${value:,.0f}"
        for name, value in top.items()
    )

    return f"Top {group} by {metric} ({period}): {rows}"


def ask(question: str) -> dict:

    llm = ChatGroq(
        model=CHAT_MODEL,
        temperature=0,
        api_key=os.getenv("GROQ_API_KEY")
    )

    router = llm.bind_tools([top_items]).invoke(
        "Call top_items only if the question asks for a ranking "
        "calculated from sales data. Otherwise reply NO.\n"
        f"Question: {question}"
    )

    if router.tool_calls:
        return {
            "answer": top_items(**router.tool_calls[0]["args"]),
            "sources": ["analytics: saas_sales_clean.csv"]
        }

    found = store().similarity_search(question, k=4)

    context = "\n\n".join(
        f"[{d.metadata['source']}]\n{d.page_content}"
        for d in found
    )

    reply = llm.invoke(
        "Answer only from the context. If it is not there, say "
        "you do not know. Do not invent numbers.\n\n"
        f"Context:\n{context}\n\nQuestion: {question}"
    )

    return {
        "answer": str(reply.content),
        "sources": sorted({
            d.metadata["source"] for d in found
        })
    }
