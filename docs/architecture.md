# Architecture

## Components

```mermaid

flowchart LR
    subgraph Clients["Odjemalci"]
        Web["Spletna aplikacija<br/>Django Templates"]
        Android["Android aplikacija<br/>React Native + Expo"]
    end

    subgraph Cloud["Oblak – Render"]
        API["Backend + REST API<br/>Django + Django REST Framework"]
        Agent["AI agent<br/>Python + LangGraph"]
        DB[("Podatkovna baza<br/>PostgreSQL")]
    end

    LLM["Ponudnik LLM<br/>OpenAI API"]

    Web -->|HTTPS| API
    Android -->|HTTPS + bearer token| API
    API --> DB
    API -->|Zahteva za AI nalogo| Agent
    Agent -->|REST API + uporabnikov žeton| API
    Agent -->|API zahteva| LLM

```

Update this diagram as the system evolves.

## Layers (backend)

Backend je organiziran v tri glavne plasti:

- **Predstavitvena plast (Presentation layer):** Django Templates skrbijo za prikaz spletnega uporabniškega vmesnika, Django REST Framework pa za obdelavo zahtev in odgovorov REST API-ja.
- **Poslovna logika (Business logic layer):** Django vsebuje logiko za upravljanje uporabnikov, virov, rezervacij in vzdrževanja. Tukaj se izvajajo poslovna pravila, kot so preverjanje razpoložljivosti virov, preprečevanje prekrivanja rezervacij in preverjanje kapacitete.
- **Podatkovna plast (Data access layer):** Django ORM omogoča komunikacijo s podatkovno bazo PostgreSQL ter shranjevanje in pridobivanje podatkov.

AI agent je ločena komponenta, razvita v Pythonu z uporabo LangGraph. Z zalednim sistemom komunicira prek REST API-ja in lahko izvaja večstopenjske naloge v imenu prijavljenega uporabnika.

## Authentication & authorization

Uporabniki se v sistem prijavijo z e-poštnim naslovom in geslom. Za avtentikacijo se uporablja Django Authentication System.

- **Spletna aplikacija:** uporablja avtentikacijo na podlagi sejnih piškotkov (session-based authentication).
- **Android aplikacija:** za komunikacijo z REST API-jem uporablja žetonsko avtentikacijo (bearer token).
- **AI agent:** pri izvajanju zahtev uporablja žeton prijavljenega uporabnika.

Sistem razlikuje med dvema glavnima vlogama:

- **Študent:** lahko pregleduje razpoložljive vire, ustvarja rezervacije in upravlja svoje rezervacije.
- **Upravitelj:** lahko upravlja vire, rezervacije in obdobja vzdrževanja.

Preverjanje uporabniških pravic se izvaja na backendu, predvsem v API-jevih končnih točkah in poslovni logiki. S tem zagotovimo, da uporabniki dostopajo samo do podatkov in funkcionalnosti, ki so jim dovoljeni.

## Deployment
Aplikacija bo gostovana v oblačni infrastrukturi Render.

- **Backend in REST API:** Django aplikacija bo delovala kot Render Web Service.
- **AI agent:** Python komponenta bo delovala kot ločena storitev na Renderju.
- **Podatkovna baza:** PostgreSQL bo gostoval kot Render Managed Database.
- **Android aplikacija:** uporabniki jo bodo namestili na svoje naprave. Z backendom bo komunicirala prek HTTPS.
- **CI/CD:** GitHub Actions bo ob spremembah kode samodejno izvedel preverjanje in testiranje. Po uspešnih preverjanjih bo Render izvedel namestitev nove različice aplikacije.
- **Skrivnosti:** API ključi, gesla podatkovne baze in Django SECRET_KEY bodo shranjeni kot okoljske spremenljivke v Renderju, ne v izvorni kodi.
- **Dnevniki:** dnevniki delovanja in napak bodo dostopni prek nadzorne plošče Render.

```mermaid

flowchart LR
    Dev["Push / merge to main"]
    CI["GitHub Actions<br/>Build + Tests"]
    Deploy["Render Deployment"]
    App["Django Web Service"]
    Agent["Python AI Agent Service"]
    DB[("Render PostgreSQL")]
    Android["Android app<br/>React Native + Expo"]

    Dev --> CI
    CI -->|Successful checks| Deploy
    Deploy --> App
    Deploy --> Agent
    App --> DB
    Android -->|HTTPS + REST API| App
    Agent -->|REST API| App

```