# 0001. Izbira tehnologij za sistem rezervacije skupnih prostorov in opreme

- **Status:** accepted
- **Date:** 2026-11-03
- **Deciders:** Kristjan Lokar, Domen Rakovec

## Context

Za razvoj sistema za rezervacijo skupnih prostorov in opreme v študentskem domu moramo izbrati tehnologije za zaledni del aplikacije, spletni uporabniški vmesnik in podatkovno bazo.

Pri izbiri želimo uporabiti tehnologije, ki omogočajo enostaven razvoj in vzdrževanje aplikacije ter učinkovito delo s podatki o uporabnikih, virih, rezervacijah in vzdrževanju. Oba člana ekipe že poznava programski jezik Python, izkušenj s spletnim razvojem pa imava manj. Zato želimo izbrati rešitev, ki omogoča postopno učenje in ponuja čim več vgrajenih funkcionalnosti.

Sistem bo poleg spletnega uporabniškega vmesnika vseboval tudi mobilno aplikacijo, REST API in AI agenta, ki bo uporabnikom pomagal pri iskanju prostih terminov in ustvarjanju rezervacij. Aplikacija bo nameščena v oblačnem okolju.

## Options considered

1. **Django + Django Templates + PostgreSQL**
   - Prednosti: uporaba Pythona, veliko vgrajenih funkcionalnosti, enostavno delo s podatkovno bazo in uporabniki.
   - Slabosti: treba se je naučiti strukture ogrodja Django, uporabniški vmesnik pa je bolj povezan z zalednim delom aplikacije.

2. **FastAPI + SQLAlchemy + PostgreSQL**
   - Prednosti: prilagodljivost, dobra podpora za razvoj API-jev in enostavna povezava z zunanjimi storitvami.
   - Slabosti: več ločenih komponent zahteva dodatno konfiguracijo in povezovanje, več funkcionalnosti je treba razviti samostojno.

3. **Node.js + NestJS + PostgreSQL**
   - Prednosti: strukturirano ogrodje za razvoj spletnih aplikacij in dobra podpora za API-je.
   - Slabosti: potrebno je osvojiti novo programsko okolje in programski jezik TypeScript.

## Decision

Izbereva naslednji tehnološki sklad:

- **Django:** zaledni del aplikacije in poslovna logika.
- **Django REST Framework:** razvoj REST API-ja za komunikacijo med zalednim delom in uporabniškimi vmesniki.
- **Django Templates:** izdelava spletnega uporabniškega vmesnika.
- **PostgreSQL:** relacijska podatkovna baza.
- **React Native + Expo:** razvoj mobilne aplikacije.
- **LangGraph:** izvajanje in upravljanje poteka dela AI agenta.
- **Render:** gostovanje in namestitev aplikacije v oblaku.

Za osnovo zalednega dela izbereva Django, saj že poznava Python. Django REST Framework omogoča dostop do funkcionalnosti prek API-ja, ki ga uporabljata spletna in mobilna aplikacija. React Native z Expo omogoča razvoj mobilne aplikacije, LangGraph pa izvedbo nalog AI agenta. Render izbereva za gostovanje aplikacije.

## Consequences

Razvoj bo enostavnejši, saj bomo lahko uporabljali Django ORM za delo s podatkovno bazo in Django Templates za izdelavo spletnih strani. Django bo omogočal tudi upravljanje uporabniških računov in pravic stanovalcev ter upraviteljev.

Naučiti se bomo morali ogrodja Django, HTML-ja in CSS-ja. Če bomo potrebovali ločen REST API za komunikacijo z zunanjimi storitvami, na primer za uporabo jezikovnega modela ali AI agenta, bomo morali aplikacijo ustrezno razširiti.

Uporaba Django REST Framework omogoča ločitev komunikacije med zalednim delom in uporabniškimi vmesniki. Mobilna aplikacija bo lahko uporabljala iste API-je kot spletna aplikacija.

Razvoj bo zahteval dodatno učenje React Native in Expo ter LangGraph. Za namestitev aplikacije bo treba poskrbeti tudi za konfiguracijo okolja, varno shranjevanje skrivnosti in povezavo med posameznimi komponentami.