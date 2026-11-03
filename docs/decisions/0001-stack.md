# 0001. Izbira tehnologij za sistem rezervacije skupnih prostorov in opreme

- **Status:** proposed
- **Date:** 2026-11-03
- **Deciders:** Kristjan Lokar, Domen Rakovec

## Context

Za razvoj sistema za rezervacijo skupnih prostorov in opreme v študentskem domu moramo izbrati tehnologije za zaledni del aplikacije, spletni uporabniški vmesnik in podatkovno bazo.

Pri izbiri želimo uporabiti tehnologije, ki omogočajo enostaven razvoj in vzdrževanje aplikacije ter učinkovito delo s podatki o uporabnikih, virih, rezervacijah in vzdrževanju. Oba člana ekipe že poznava programski jezik Python, izkušenj s spletnim razvojem pa imava manj. Zato želimo izbrati rešitev, ki omogoča postopno učenje in ponuja čim več vgrajenih funkcionalnosti.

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

Izbereva **Django, Django Templates in PostgreSQL**. Tako lahko uporabiva obstoječe znanje Pythona, Django pa ponuja veliko vgrajenih funkcionalnosti, ki bodo olajšale razvoj aplikacije. Izbira omogoča tudi enostavno upravljanje uporabnikov, podatkovne baze in rezervacij.

## Consequences

Razvoj bo enostavnejši, saj bomo lahko uporabljali Django ORM za delo s podatkovno bazo in Django Templates za izdelavo spletnih strani. Django bo omogočal tudi upravljanje uporabniških računov in pravic stanovalcev ter upraviteljev.

Naučiti se bomo morali ogrodja Django, HTML-ja in CSS-ja. Če bomo potrebovali ločen REST API za komunikacijo z zunanjimi storitvami, na primer za uporabo jezikovnega modela ali AI agenta, bomo morali aplikacijo ustrezno razširiti.