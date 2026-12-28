
# DomBook

> DomBook je spletna in mobilna aplikacija za rezervacijo skupnih prostorov in opreme za stanovalce v študentskih domovih, na primer pralnih strojev, sušilnih strojev, fitnesa in skupne kuhinje.

## Authors

| Name | GitHub | Main responsibilities |
|------|--------|-----------------------|
| Domen Rakovec | @domenrakovec3 | Django zaledje, podatkovni modeli, migracije, REST API, JWT, dovoljenja in testi API-ja |
| Kristjan Lokar | @doctor-KL | Spletni tokovi v Django Templates, prikaz prostih terminov, Docker Compose, GitHub Actions, namestitev v oblak (Render), razvoj mobilnega odjemalca in priprava demonstracije |

## Live system

| Part | URL |
|------|-----|
| Web app | https://dombook.onrender.com/login/ |
| API | https://dombook.onrender.com/api/resources/ |
| API documentation | [OpenAPI specifikacija](docs/api/openapi.yaml) |
| Health check | https://dombook.onrender.com/health/ |
| Mobile app | [Prenos Android APK](https://expo.dev/accounts/developer-kl/projects/mobile/builds/930b94f1-070a-43fe-94e8-9568c94ebd51) / [Dokumentacija](docs/mobile.md) |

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
| Mobile | React Native, Expo, TypeScript, React Navigation, Expo SecureStore, AsyncStorage, NetInfo, EAS Build |
| Cloud | Render Web Service (Docker), Render PostgreSQL, Gunicorn, WhiteNoise |
| CI/CD | GitHub Actions, Render Deploy Hook |
| LLM provider | … |

Reasons: see [docs/decisions/](docs/decisions/).

## Running locally

### Prerequisites

- Git
- Docker z Docker Compose. Na Windows pred zagonom odpri Docker Desktop in počakaj, da se zažene.

Vse ukaze izvedi iz korena repozitorija, razen če je navedeno drugače.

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
| Stanovalec | `stanovalec` | http://localhost:8080/resources/ |
| Upravitelj | `upravitelj` | http://localhost:8080/admin/ |

### Tests

Ko PostgreSQL teče, zaženi:

```bash
docker compose run --rm --no-deps api sh -c "cd /app/src && python manage.py test"
```

GitHub Actions ob pull requestih ter spremembah vej `main` in `final-dev` izvede tri neodvisna preverjanja:

- Django testi (`build-and-test`).
- Preverjanje specifikacije OpenAPI (`openapi-lint`).
- Namestitev mobilnih odvisnosti in preverjanje TypeScript kode (`mobile-check`).

Ob uspešno opravljenih vseh treh preverjanjih po spremembi veje `final-dev` se prek Render Deploy Hooka samodejno sproži namestitev nove različice aplikacije v oblak.

### Mobile app

Mobilni odjemalec omogoča prijavo, pregled virov, preverjanje razpoložljivosti ter ustvarjanje, urejanje in preklic rezervacij.

Aplikacija podpira tudi omejeno delovanje brez internetne povezave s prikazom lokalno predpomnjenih podatkov.

#### Prerequisites

- Node.js in npm
- Expo Go na združljivi mobilni napravi

#### Start

Iz korenske mape repozitorija izvedi:

```bash
cd mobile
npm ci
npx expo start
```

Prikazano QR-kodo odpri z aplikacijo Expo Go.

Mobilni odjemalec privzeto uporablja produkcijski REST API:

https://dombook.onrender.com/api

Za uporabo produkcijskega API-ja lokalni zagon Docker okolja ni potreben. Za prijavo potrebujemo veljavne uporabniške podatke produkcijskega okolja.

Naslov API-ja je določen v datoteki `mobile/src/config/api.ts`.

Za uporabo lokalnega API-ja je treba naslov prilagoditi tako, da je lokalno zaledje dosegljivo iz mobilne naprave oziroma emulatorja.

#### Mobile checks

Iz mape `mobile/` izvedi:

```bash
npx tsc --noEmit
npx expo-doctor
```

#### Android APK

Za izdelavo samostojne Android aplikacije uporabljamo EAS Build.

Iz mape `mobile/` izvedi:

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Za gradnjo povezanega projekta je potreben ustrezen dostop do projekta na platformi Expo.

Po uspešni gradnji je mogoče APK prenesti in namestiti neposredno na Android napravo.

Samostojna Android aplikacija za delovanje ne potrebuje Expo Go ali lokalnega razvojnega strežnika.

Podrobnejša dokumentacija mobilnega odjemalca je na voljo v [docs/mobile.md](docs/mobile.md).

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
| [docs/mobile.md](docs/mobile.md) | Arhitektura mobilnega odjemalca, funkcionalnosti, avtentikacija, offline delovanje, testiranje in izdelava APK-ja |
