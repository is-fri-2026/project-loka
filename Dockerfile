
# 1. stopnja: priprava Python odvisnosti
FROM python:3.12.7-slim AS builder

WORKDIR /build

COPY requirements.txt .

RUN python -m pip install --no-cache-dir --prefix=/install -r requirements.txt


# 2. stopnja: končna slika aplikacije
FROM python:3.12.7-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Prenesemo nameščene knjižnice iz prve stopnje
COPY --from=builder /install /usr/local

# Prenesemo izvorno kodo aplikacije
COPY src/ ./src/

# Ustvarimo uporabnika brez administratorskih pravic
RUN useradd --create-home --uid 10001 appuser

USER appuser

EXPOSE 8080

CMD ["python", "src/manage.py", "runserver", "0.0.0.0:8080"]