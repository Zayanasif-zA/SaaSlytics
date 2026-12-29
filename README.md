# SaaSlytics
**AI-Powered SaaS Business Intelligence & Analytics System**

## Problem Statement
SaaS companies record thousands of sales transactions across products, countries and customer segments. In raw form, this data does not show where revenue is earned, where profit is lost, or how demand may change. As a result, pricing, discount and sales-planning decisions are often based on assumptions. SaaSlytics aims to turn these records into clear analysis, forecasts and decision support.

## Dataset
[AWS SaaS Sales (Kaggle)](https://www.kaggle.com/datasets/nnthanh101/aws-saas-sales): 9,994 B2B sales records, 2020 to 2023 (sample data).

## Completed
- Data quality checks: no missing, duplicate or invalid records found
- Exploratory analysis of trends, products, countries, customers and discounts
- Automated data profiling report

## Planned
## 🤖 Machine Learning Model (Sales Forecasting)

The Machine Learning pipeline for monthly product sales forecasting is complete and exported for backend integration.

### Key Steps Implemented
- **Data Aggregation:** Grouped raw transactional records into clean monthly totals per product using pivot tables (`fill_value=0` for zero-sale months).
- **Feature Engineering:** Created lag features (`last_month`, `two_months_ago`), a 3-month rolling average (`avg_3_months`), and one-hot encoded `product` and `month_number` without data leakage.
- **Time-Based Split:** Split data chronologically into **462 training records** (`< 2023-01`) and **168 testing records** (`>= 2023-01`).
- **Model & Export:** Trained a `LinearRegression` model using `scikit-learn` and saved the model along with feature columns to `backend/model.joblib`.

### Model Evaluation (Test Set)

| Metric | Baseline | Linear Regression Model | Improvement |
| :--- | :---: | :---: | :---: |
| **MAE** | 2,702 | **2,123** | -21.4% (Lower Error) |
| **RMSE** | 4,372 | **3,242** | -25.8% (Lower Error) |
| **R² Score** | 0.10 | **0.51** | +0.41 (5x Better Fit) |



- FastAPI backend
- React dashboard
- RAG assistant
- Docker packaging and Render deployment

## Key Findings
- Sales grew 52% from 2020 to 2023.
- Discounts above 20% are associated with a combined loss of about $135K.
- Marketing Suite is loss-making overall.

## Tech Stack
Python, pandas, Matplotlib, Jupyter (current); Scikit-learn, FastAPI, React, LangChain, FAISS, Docker (planned)

## Project Structure
```
data/        datasets
notebooks/   cleaning, EDA and model notebooks
backend/     API (planned)
frontend/    dashboard (planned)
```

## Setup (Windows)
Requires Python 3.12, Git and VS Code with the Python and Jupyter extensions.

```
git clone https://github.com/Zayanasif-zA/SaaSlytics.git
cd SaaSlytics
python -m venv saaslytics_env
saaslytics_env\Scripts\activate
python -m pip install -r requirements.txt
python -m pip install ipykernel
```

Open the folder in VS Code, select the `saaslytics_env` kernel and run the notebooks in order:
1. `notebooks/01_cleaning.ipynb`
2. `notebooks/02_eda.ipynb`
