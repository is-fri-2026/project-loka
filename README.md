# Project name

>DomBook je spletna aplikacija za rezervacijo skupnih prostorov in opreme za stanovalce v študentskih domovih, na primer pralnih strojev, sušilnih strojev, fitnesa in skupne kuhinje.


## Authors

| Name | GitHub | Main responsibilities |
|------|--------|-----------------------|
| Domen Rakovec | @domenrakovec3 |Django zaledje, podatkovni modeli, migracije, REST API, JWT, dovoljenja in testi API-ja |
| Kristjan Lokar | @doctor-KL | Spletni tokovi v Django Templates, prikaz prostih terminov, Docker Compose, GitHub Actions, namestitev v oblak (Render) in priprava demonstracije |
<!-- Lab repository: one row. Project repository: both team members. -->

## Live system

| Part | URL |
|------|-----|
| Web app | https://dombook.onrender.com/login/ |
| API | https://dombook.onrender.com/api/resources/ |
| API documentation | [OpenAPI specifikacija](docs/api/openapi.yaml) |
| Health check | https://dombook.onrender.com/health/ |
| Mobile app | build instructions below / APK in Releases |

## Architecture

See [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    Web[Web app] --> API
    Mobile[Mobile app] --> API
    Agent[AI agent] --> API
    API --> DB[(Database)]
    API --> LLM[LLM provider]
```

## Stack

| Part | Technology |
|------|------------|
| Backend | Python 3.12, Django, Django REST Framework |
| Web front end | Django Templates, JavaScript za prikaz prostih terminov, Django Admin |
| Database | PostgreSQL 17, Django ORM |
| Mobile | … |
| Cloud | Render Web Service (Docker), Render PostgreSQL, Gunicorn, WhiteNoise |
| CI/CD | GitHub Actions, Render Deploy Hook |
| LLM provider | … |

Reasons: see [docs/decisions/](docs/decisions/).

## Running locally

### Prerequisites

- Git
- Docker z Docker Compose. Na Windows pred zagonom odpri Docker Desktop in počakaj, da se zažene.

Vse ukaze izvedi iz korena repozitorija.

### Configuration (secrets)

V korenu repozitorija ustvari lokalno datoteko `.env` in vanjo zapiši:

```dotenv
DEMO_MANAGER_PASSWORD=<geslo-za-upravitelja>
DEMO_RESIDENT_PASSWORD=<geslo-za-stanovalca>
```

Vzorčni vrednosti zamenjaj s svojima lokalnima demo gesloma. Datoteka `.env` je v `.gitignore` in ostane na tvojem računalniku.

### Start

```bash
docker compose up -d --wait db
docker compose build api
docker compose run --rm --no-deps api python src/manage.py migrate --noinput
docker compose run --rm --no-deps api python src/manage.py seed_demo
docker compose up -d api
```

Ukaz `migrate` pripravi tabele v PostgreSQL. `seed_demo` ustvari dva demo računa in šest virov. Gesli iz `.env` se uporabita ob ustvarjanju računov. Ob ponovnem zagonu `seed_demo` obstoječi računi obdržijo svoja gesla.

| Vloga | Uporabniško ime | Vstopna stran |
| --- | --- | --- |
| Stanovalec | `stanovalec` | <http://localhost:8080/resources/> |
| Upravitelj | `upravitelj` | <http://localhost:8080/admin/> |

### Tests

Ko PostgreSQL teče, zaženi:

```bash
docker compose run --rm --no-deps api sh -c "cd /app/src && python manage.py test"
```

GitHub Actions ob pull requestih ter spremembah vej `main` in `final-dev` zažene Django teste in preveri specifikacijo OpenAPI.

Ob uspešno opravljenih preverjanjih po spremembi veje `final-dev` se prek Render Deploy Hooka samodejno sproži namestitev nove različice aplikacije v oblak.

Pred končno oddajo bo samodejna namestitev preusmerjena na vejo `main`.

### Mobile app
How to build and run it, and how to point it to a local or production API.

## Documentation

| Document | Content |
|----------|---------|
| [docs/proposal.md](docs/proposal.md) | Problem, users, user stories |
| [docs/data-model.md](docs/data-model.md) | ER diagram |
| [docs/architecture.md](docs/architecture.md) | Components and deployment |
| [docs/api/openapi.yaml](docs/api/openapi.yaml) | REST API contract |
| [docs/agent.md](docs/agent.md) | Agent tools and guardrails |
| [docs/decisions/](docs/decisions/) | Architecture decision records |
| [docs/ai-usage-log.md](docs/ai-usage-log.md) | How we used AI tools |
| [docs/deployment.md](docs/deployment.md) | Namestitev v oblak, produkcijska konfiguracija in CI/CD |
