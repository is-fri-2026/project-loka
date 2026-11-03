# Data Model

Replace the example with your own model. Requirements: at least 3 entities, one 1:N and one M:N relationship.

```mermaid
erDiagram
    OSEBA ||--o{ REZERVACIJA : ustvari
    VIR ||--o{ REZERVACIJA : ima
    VIR ||--o{ VZDRZEVANJE : ima

    OSEBA {
        int id_osebe PK
        string ime
        string priimek
        string e_posta
        string geslo
        string vloga
    }

    VIR {
        int id_vira PK
        string naziv
        string tip
        string lokacija
        int kapaciteta
        string status
    }

    REZERVACIJA {
        int id_rezervacije PK
        int id_osebe FK
        int id_vira FK
        date datum
        time ura_zacetka
        time ura_konca
        string status
    }

    VZDRZEVANJE {
        int id_vzdrzevanja PK
        int id_vira FK
        datetime zacetek
        datetime konec
        string opis
    }

```

## Entities

| Entity | Description | Important rules / constraints |
|--------|-------------|-------------------------------|
| | | |

## Business rules
<!-- e.g. "A room cannot have two bookings that overlap in time." -->
