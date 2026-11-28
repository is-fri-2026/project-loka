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
        datetime zacetek
        datetime konec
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
| OSEBA | Uporabnik sistema, ki je lahko študent ali upravitelj študentskega doma. | Vsaka oseba ima enoličen e-poštni naslov. Vloga osebe določa njene pravice v sistemu. |
| VIR | Skupni prostor ali oprema, ki jo je mogoče rezervirati (npr. pralni stroj, fitnes, kuhinja). | Vsak vir ima določeno kapaciteto in status, ki določa, ali je na voljo za rezervacije. |
| REZERVACIJA | Rezervacija določenega vira s strani posamezne osebe za izbrani časovni termin. | Vsaka rezervacija pripada natanko eni osebi in enemu viru. Ima določen čas začetka, čas konca in status. Čas konca mora biti poznejši od časa začetka. |
| VZDRZEVANJE | Evidenca obdobij, v katerih vir zaradi vzdrževanja ni na voljo za uporabo. | Vsako vzdrževanje se nanaša na natanko en vir. Čas začetka mora biti pred časom konca vzdrževanja. |

## Business rules

1. Stanovalec lahko ustvarja rezervacije samo v svojem imenu.
2. Vsaka rezervacija mora pripadati natanko eni osebi in enemu viru.
3. Rezervacije so mogoče v fiksnih enournih terminih, ki se začnejo ob polni uri.
4. Število aktivnih rezervacij za posamezen vir in termin ne sme preseči njegove največje kapacitete.
5. Oseba ne more ustvariti več rezervacij za isti vir in isti časovni termin.
6. Rezervacija ni mogoča v obdobju, ko je vir zaradi vzdrževanja nedostopen.
7. Samo upravitelj lahko dodaja, spreminja in deaktivira vire ter upravlja obdobja vzdrževanja.
8. Rezervacija je mogoča samo za aktiven vir.
9. Stanovalec lahko prekliče svojo rezervacijo, upravitelj pa lahko prekliče ali spremeni katerokoli rezervacijo.
10. Vsaka rezervacija mora imeti veljaven datum in čas, pri čemer mora biti čas konca poznejši od časa začetka.
11. Preklicana rezervacija ne zaseda več kapacitete vira v izbranem terminu.