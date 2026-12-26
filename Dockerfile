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

# Prenesemo zagonsko skripto
COPY start.sh .

# Ustvarimo uporabnika brez administratorskih pravic
RUN useradd --create-home --uid 10001 appuser

# Pripravimo mapo za statične datoteke in nastavimo dovoljenja
RUN mkdir -p /app/src/staticfiles && \
    chown -R appuser:appuser /app/src/staticfiles && \
    chmod +x /app/start.sh

USER appuser

EXPOSE 8080

# Zaženemo aplikacijo v produkcijskem okolju
CMD ["./start.sh"]