FROM python:3.12-slim
WORKDIR /app
COPY deploy-requirements.txt .
RUN pip install --no-cache-dir -r deploy-requirements.txt
COPY backend ./backend
COPY data ./data
WORKDIR /app/backend
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]