# Namestitev v oblak

## 1. Produkcijsko okolje

Aplikacija DomBook je nameščena na platformi Render v regiji Frankfurt. Za izvajanje aplikacije uporabljamo Render Web Service z Dockerjem, za shranjevanje podatkov pa upravljano podatkovno bazo PostgreSQL 17.

| Komponenta | Tehnologija |
|---|---|
| Platforma | Render |
| Izvajalno okolje | Docker |
| Spletni strežnik | Gunicorn |
| Zaledje | Django, Django REST Framework |
| Statične datoteke | WhiteNoise |
| Podatkovna baza | Render PostgreSQL 17 |
| CI/CD | GitHub Actions, Render Deploy Hook |
| Komunikacija | HTTPS |

## 2. Javno dostopne storitve

| Storitev | URL |
|---|---|
| Spletna aplikacija | https://dombook.onrender.com/login/ |
| REST API (viri) | https://dombook.onrender.com/api/resources/ |
| Administracija | https://dombook.onrender.com/admin/ |
| Preverjanje delovanja | https://dombook.onrender.com/health/ |

## 3. Arhitektura namestitve

```mermaid
flowchart LR
    U[Uporabnik] -->|HTTPS| R[Render Web Service]
    subgraph Render
        R --> G[Gunicorn]
        G --> D[Django / REST API]
        D --> P[(PostgreSQL 17)]
        D --> W[WhiteNoise]
    end
    GH[GitHub Actions] -->|Deploy Hook| R
```

Podatkovna baza je z aplikacijo povezana prek notranjega omrežja platforme Render.

## 4. Postopek namestitve

Datoteka `Dockerfile` določa večstopenjsko gradnjo Docker slike. Aplikacija se izvaja pod neprivilegiranim uporabnikom.

Ob zagonu kontejnerja se izvede skripta `start.sh`, ki:

1. Izvede migracije podatkovne baze.
2. Po potrebi inicializira demonstracijske podatke.
3. Zbere in pripravi statične datoteke.
4. Zažene produkcijski spletni strežnik Gunicorn.

Če kateri izmed ukazov ne uspe, se izvajanje zagonske skripte prekine.

Migracije se izvedejo ob vsakem zagonu nove različice aplikacije, pri čemer Django izvede samo še neizvedene migracije.

## 5. Okoljske spremenljivke

Produkcijska konfiguracija je ločena od lokalnega razvojnega okolja. Okoljske spremenljivke so nastavljene na platformi Render in niso zapisane v repozitoriju.

| Spremenljivka | Namen |
|---|---|
| `DJANGO_DEBUG` | Izklop razvojnega načina (`False`) |
| `DJANGO_SECRET_KEY` | Skrivni ključ aplikacije |
| `DB_NAME` | Ime podatkovne baze |
| `DB_USER` | Uporabniško ime podatkovne baze |
| `DB_PASSWORD` | Geslo podatkovne baze |
| `DB_HOST` | Notranji naslov podatkovne baze |
| `DB_PORT` | Vrata podatkovne baze |
| `RENDER_EXTERNAL_HOSTNAME` | Javno ime gostitelja, ki ga zagotovi Render |
| `PORT` | Vrata spletnega strežnika, ki jih zagotovi Render |
| `SEED_DEMO` | Omogočanje inicializacije demonstracijskih podatkov |
| `DEMO_MANAGER_PASSWORD` | Začetno geslo demonstracijskega upravitelja |
| `DEMO_RESIDENT_PASSWORD` | Začetno geslo demonstracijskega stanovalca |

Spremenljivki z demonstracijskima gesloma sta potrebni samo pri inicializaciji demonstracijskih podatkov.

## 6. Varnost produkcijskega okolja

V produkcijskem okolju so uporabljeni naslednji varnostni ukrepi:

- Izklop razvojnega načina Django.
- Obvezna nastavitev skrivnega ključa in podatkov za povezavo s podatkovno bazo.
- Omejitev dovoljenih imen gostiteljev.
- Preusmeritev HTTP zahtev na HTTPS.
- Varni sejni in CSRF piškotki.
- JWT avtentikacija za zaščitene operacije REST API-ja.
- Izvajanje aplikacije pod neprivilegiranim uporabnikom v Docker kontejnerju.

## 7. Samodejna namestitev (CI/CD)

Proces CI/CD je definiran v datoteki `.github/workflows/ci.yml`.

Ob vsakem pull requestu se izvedejo Django testi in preverjanje specifikacije OpenAPI. Preverjanja se izvedejo tudi ob spremembah vej `main` in `final-dev`.

Po uspešnih preverjanjih ob spremembi veje `final-dev` GitHub Actions prek Render Deploy Hooka sproži namestitev nove različice aplikacije.

Naslov Deploy Hooka je shranjen kot GitHub Actions Secret z imenom `RENDER_DEPLOY_HOOK`.

```mermaid
flowchart TD
    A[Push v final-dev] --> B[Django testi]
    A --> C[Preverjanje OpenAPI]
    B --> D{Obe preverjanji uspešni?}
    C --> D
    D -->|Da| E[Render Deploy Hook]
    D -->|Ne| F[Namestitev se ne izvede]
    E --> G[Gradnja Docker slike]
    G --> H[Migracije in statične datoteke]
    H --> I[Zagon aplikacije]
```

Veja `final-dev` se začasno uporablja za integracijo in testiranje novih funkcionalnosti. Pred končno oddajo bo samodejna namestitev preusmerjena na vejo `main`.

## 8. Preverjanje delovanja in beleženje dogodkov

Endpoint `/health/` preverja delovanje aplikacije in povezavo s podatkovno bazo z izvedbo poizvedbe `SELECT 1`.

| HTTP status | Odgovor | Pomen |
|---|---|---|
| 200 | `{"status": "healthy"}` | Aplikacija in povezava s podatkovno bazo delujeta. |
| 503 | `{"status": "unhealthy"}` | Povezava s podatkovno bazo ni uspela. |

Render uporablja ta endpoint za preverjanje delovanja aplikacije.

Produkcijski dnevniki so dostopni v razdelku Logs na nadzorni plošči Render. Vključujejo dogodke aplikacije, napake, HTTP zahteve in izpise zagonske skripte.

## 9. Preverjanje namestitve

Uspešno so bila izvedena naslednja preverjanja:

- Lokalni zagon produkcijskega Docker kontejnerja.
- Izvedba vseh 21 Django testov.
- Izvedba migracij podatkovne baze.
- Odziv health check endpointa ob delujoči in nedostopni podatkovni bazi v lokalnem okolju.
- Dostop do produkcijske aplikacije prek HTTPS.
- Prikaz statičnih datotek.
- Inicializacija demonstracijskih uporabnikov in virov.
- Prijava in pridobivanje JWT žetonov.
- Pridobivanje podatkov prek produkcijskega REST API-ja.
- Samodejna namestitev po združitvi sprememb v vejo `final-dev`.

## 10. Omejitve gostovanja

Za gostovanje uporabljamo brezplačni paket platforme Render, ki je primeren za razvoj, testiranje in demonstracijo projekta.

Spletna storitev lahko po obdobju neaktivnosti preide v stanje mirovanja, zato lahko prva zahteva traja dlje. Brezplačna podatkovna baza ima časovno omejeno življenjsko dobo.

Pred končno predstavitvijo je treba preveriti veljavnost podatkovne baze in dostopnost vseh produkcijskih storitev.