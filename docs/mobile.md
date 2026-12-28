
# Mobilni odjemalec – DomBook

## 1. Namen

Mobilni odjemalec DomBook omogoča stanovalcem študentskega doma
pregled skupnih virov, preverjanje razpoložljivosti ter ustvarjanje,
urejanje in preklic rezervacij.

Upraviteljem omogoča pregled vseh rezervacij in njihov preklic.

Mobilna aplikacija uporablja produkcijski REST API, nameščen
na platformi Render, ter si s spletnim odjemalcem deli isto
zaledje in podatkovno bazo.

## 2. Uporabljene tehnologije

| Tehnologija | Namen |
|---|---|
| React Native | Razvoj mobilnega uporabniškega vmesnika |
| Expo | Razvojno okolje za mobilne aplikacije |
| TypeScript | Statično preverjanje tipov |
| React Navigation | Navigacija med zasloni |
| Expo SecureStore | Varno lokalno shranjevanje žetonov |
| AsyncStorage | Lokalni predpomnilnik podatkov |
| NetInfo | Spremljanje omrežne povezave |
| jwt-decode | Branje časovne veljavnosti JWT žetonov |
| EAS Build | Izdelava samostojne Android aplikacije |
| Django REST Framework | Produkcijski REST API |

## 3. Arhitektura

Mobilni odjemalec uporablja večplastno arhitekturo, ki ločuje
uporabniški vmesnik, aplikacijsko logiko, dostop do podatkov
in komunikacijo z zaledjem.

```mermaid
flowchart TD
    UI["Uporabniški vmesnik<br/>Screens, Components, Navigation"]
    LOGIC["Aplikacijska logika<br/>Hooks, AuthContext"]
    REPO["Podatkovna plast<br/>Repositories"]
    API["Komunikacijska plast<br/>API Client"]
    STORAGE["Lokalna shramba<br/>SecureStore, AsyncStorage"]
    SERVER["Django REST API<br/>Render"]
    DB[("PostgreSQL")]

    UI --> LOGIC
    LOGIC --> REPO
    LOGIC --> API
    LOGIC --> STORAGE
    REPO --> API
    REPO --> STORAGE
    API --> STORAGE
    API -->|HTTPS / JSON / JWT| SERVER
    SERVER --> DB
```

### 3.1 Organizacija izvorne kode

| Mapa | Odgovornost |
|---|---|
| `src/screens/` | Posamezni zasloni aplikacije |
| `src/components/` | Ponovno uporabne komponente |
| `src/navigation/` | Navigacija med zasloni |
| `src/hooks/` | Aplikacijska logika in upravljanje stanja |
| `src/context/` | Upravljanje uporabniške seje |
| `src/repositories/` | Dostop do oddaljenih in lokalnih podatkov |
| `src/api/` | Komunikacija z REST API-jem |
| `src/storage/` | Lokalno shranjevanje podatkov |
| `src/types/` | Definicije podatkovnih tipov |
| `src/config/` | Konfiguracija aplikacije |
| `src/utils/` | Pomožne funkcije |

## 4. Funkcionalnosti

### 4.1 Stanovalec

- Prijava in odjava.
- Pregled seznama virov.
- Pregled podrobnosti posameznega vira.
- Preverjanje razpoložljivosti terminov.
- Ustvarjanje rezervacij.
- Pregled lastnih rezervacij.
- Urejanje prihodnjih aktivnih rezervacij.
- Preklic prihodnjih aktivnih rezervacij.
- Pregled zgodovine rezervacij.

### 4.2 Upravitelj

- Prijava in odjava.
- Pregled virov in njihove razpoložljivosti.
- Pregled rezervacij vseh uporabnikov.
- Preklic prihodnjih aktivnih rezervacij.

Dovoljenja se preverjajo tudi na strežniški strani.
Omejitve uporabniškega vmesnika niso edini varnostni mehanizem.

## 5. Komunikacija s produkcijskim API-jem

Osnovni naslov produkcijskega API-ja:

https://dombook.onrender.com/api

Mobilni odjemalec uporablja naslednje končne točke:

| Metoda | Končna točka | Namen |
|---|---|---|
| POST | `/api/token/` | Prijava uporabnika |
| POST | `/api/token/refresh/` | Obnova dostopnega žetona |
| GET | `/api/me/` | Pridobivanje uporabniškega profila |
| GET | `/api/resources/` | Seznam virov |
| GET | `/api/resources/{id}/` | Podrobnosti vira |
| GET | `/api/resources/{id}/availability/` | Razpoložljivost vira |
| GET | `/api/reservations/` | Seznam rezervacij |
| GET | `/api/reservations/{id}/` | Podrobnosti rezervacije |
| POST | `/api/reservations/` | Ustvarjanje rezervacije |
| PATCH | `/api/reservations/{id}/` | Urejanje rezervacije |
| POST | `/api/reservations/{id}/cancel/` | Preklic rezervacije |

Komunikacija poteka prek protokola HTTPS.
Podatki se izmenjujejo v formatu JSON.

Časovna omejitev posamezne omrežne zahteve je 60 sekund,
predvsem zaradi možnosti hladnega zagona brezplačne
storitve na platformi Render.

## 6. Avtentikacija in varnost

### 6.1 Upravljanje žetonov

Avtentikacija temelji na JWT žetonih:

- Access token: veljavnost 30 minut.
- Refresh token: veljavnost 24 ur.

Žetoni se shranjujejo v Expo SecureStore in ne v običajni
lokalni predpomnilnik.

Ob odgovoru HTTP 401 aplikacija poskusi obnoviti dostopni
žeton in ponoviti prvotno zahtevo.

Če obnovitev zaradi neveljavnega refresh tokena ni mogoča,
aplikacija zaključi uporabniško sejo.

### 6.2 Samodejna obnovitev dostopnega žetona

```mermaid
sequenceDiagram
    participant M as Mobilni odjemalec
    participant A as REST API

    M->>A: Zahteva z dostopnim žetonom
    A-->>M: HTTP 401
    M->>A: Zahteva za obnovitev žetona
    alt Veljaven refresh token
        A-->>M: Nov access token
        M->>A: Ponovitev prvotne zahteve
        A-->>M: Zahtevani podatki
    else Neveljaven refresh token
        A-->>M: Zavrnitev zahteve
        Note over M: Čiščenje lokalne seje in odjava
    end
```

### 6.3 Zaščita pred tekmovalnimi stanji

Za preprečevanje konfliktov med sočasnimi operacijami
so implementirani naslednji mehanizmi:

- Skupna operacija obnavljanja dostopnega žetona.
- Generacijski identifikator uporabniške seje.
- Preverjanje generacije po asinhronih operacijah.
- Zaporedno izvajanje lokalnih operacij nad žetoni.
- Zaporedno izvajanje operacij nad predpomnilnikom.
- Preprečevanje večkratnega pošiljanja rezervacijskih zahtev.

Ob odjavi ali novi prijavi se generacija seje spremeni.
Zakasnjeni odgovori prejšnje seje zato ne smejo spreminjati
podatkov nove uporabniške seje.

### 6.4 Odjava

Ob odjavi aplikacija odstrani:

- Dostopni žeton.
- Osvežitveni žeton.
- Lokalno shranjeni uporabniški profil.
- Lokalni predpomnilnik aplikacije.

## 7. Delovanje brez internetne povezave

Mobilni odjemalec omogoča omejeno delovanje brez povezave.

Lokalno se shranjujejo:

- Seznam virov.
- Podrobnosti obiskanih virov.
- Seznam rezervacij.
- Čas zadnje sinhronizacije podatkov.

Predpomnilnik je ločen glede na identifikator uporabnika.

Ob nedostopnosti omrežja aplikacija prikaže lokalno
shranjene podatke, če so na voljo, ter uporabnika opozori,
da podatki morda niso več aktualni.

### 7.1 Omejitve offline delovanja

Brez internetne povezave ni mogoče:

- Izvesti nove prijave.
- Preveriti aktualne razpoložljivosti terminov.
- Ustvariti rezervacije.
- Urediti rezervacije.
- Preklicati rezervacije.

Spremembe rezervacij zahtevajo povezavo s strežnikom,
saj mora zaledje preveriti poslovna pravila, kapaciteto
vira in morebitne konflikte terminov.

### 7.2 Ponovna vzpostavitev povezave

Ob ponovni vzpostavitvi internetne povezave aplikacija
poskusi obnoviti offline uporabniško sejo ter samodejno
osvežiti podatke na aktivnem seznamu virov ali rezervacij.

### 7.3 Časovna omejitev offline seje

Offline seja je dovoljena samo ob lokalno shranjenem
uporabniškem profilu in časovno veljavnem refresh tokenu.

Med aktivno uporabo aplikacije se veljavnost offline
seje preverja vsakih 30 sekund.

Ob poteku žetona aplikacija zaključi sejo.

## 8. Obravnava napak

Aplikacija obravnava naslednje primere:

- Napačni prijavni podatki.
- Potekla uporabniška seja.
- Nezadostna uporabniška dovoljenja.
- Nedostopnost internetne povezave.
- Prekoračitev časovne omejitve zahteve.
- Nedostopnost produkcijskega strežnika.
- Neveljavni ali zasedeni rezervacijski termini.
- Neuspešno ustvarjanje, urejanje ali preklic rezervacije.

Uporabniški vmesnik prikazuje stanje nalaganja,
razumljiva obvestila o napakah in možnosti ponovnega
poskusa, kjer je to smiselno.

## 9. Lokalni razvoj

Za lokalni razvoj potrebujemo Node.js, npm in Expo Go.

Iz korenske mape repozitorija izvedemo:

```bash
cd mobile
npm ci
npx expo start
```

Prikazano QR-kodo odpremo z aplikacijo Expo Go
na združljivi mobilni napravi.

Mobilni odjemalec privzeto uporablja produkcijski REST API,
zato za njegovo uporabo ni potreben lokalni zagon
Django zaledja ali PostgreSQL podatkovne baze.

### 9.1 Tehnično preverjanje

```bash
npx tsc --noEmit
npx expo-doctor
```

## 10. Izdelava samostojne Android aplikacije

Za izdelavo namestitvene datoteke APK uporabljamo EAS Build.

Konfiguracija aplikacije:

| Lastnost | Vrednost |
|---|---|
| Ime aplikacije | DomBook |
| Različica | 1.0.0 |
| Android package | si.dombook.mobile |
| Profil gradnje | preview |
| Distribucija | internal |
| Format | APK |

Postopek gradnje:

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Gradnja poteka na oddaljenih strežnikih EAS.

Po uspešni gradnji je mogoče APK prenesti in namestiti
na Android napravo brez aplikacije Expo Go ali lokalnega
razvojnega strežnika.

### 10.1 Prenos aplikacije

Prva uspešna gradnja Android aplikacije (v1.0.0) je bila
izvedena 28. 12. 2026.

[Prenos Android APK – DomBook v1.0.0](https://expo.dev/accounts/developer-kl/projects/mobile/builds/930b94f1-070a-43fe-94e8-9568c94ebd51)

Gradnja APK-ja je bila uspešna, testiranje samostojne
aplikacije na fizični Android napravi pa še ni bilo izvedeno.

## 11. Testiranje

Mobilni odjemalec je bil ročno testiran na fizični
iOS napravi prek Expo Go in produkcijskega REST API-ja.

### 11.1 Funkcionalno testiranje

| Področje | Število testov | Uspešni testi |
|---|---:|---:|
| Avtentikacija | 4 | 4 |
| Viri in rezervacije | 8 | 8 |
| Uporabniške vloge | 4 | 4 |
| Offline delovanje | 5 | 5 |
| Integracija s produkcijskim okoljem | 3 | 3 |
| **Skupaj** | **24** | **24** |

### 11.2 Varnostno testiranje

Uspešno so bili preverjeni naslednji scenariji:

- Samodejna obnovitev neveljavnega access tokena.
- Samodejna odjava ob neveljavnem refresh tokenu.
- Simuliran časovni potek offline seje.
- Sočasno obnavljanje dostopnega žetona.
- Odjava med izvajanjem omrežne zahteve.
- Prijava drugega uporabnika med izvajanjem stare zahteve.
- Ponovna prijava istega uporabnika med izvajanjem stare zahteve.

Začasne simulacije in zakasnitve so bile po testiranju
odstranjene iz izvorne kode.

### 11.3 Avtomatizirano preverjanje (CI)

Mobilni odjemalec je vključen v obstoječi GitHub Actions
CI/CD proces prek samostojnega joba `mobile-check`.

Preverjanje vključuje:

- Pripravo okolja Node.js 24 LTS.
- Namestitev odvisnosti z ukazom `npm ci`.
- Statično preverjanje TypeScript kode z ukazom `npx tsc --noEmit`.

Uspešno mobilno preverjanje je poleg Django testov in
preverjanja OpenAPI specifikacije pogoj za samodejno
namestitev zaledja v produkcijsko okolje.

Izdelava Android APK-ja poteka ločeno prek EAS Build
in se ne izvaja ob vsakem commitu.

Statično preverjanje ne nadomešča funkcionalnega
testiranja na mobilni napravi.


## 12. Omejitve in možnosti nadaljnjega razvoja

- Offline delovanje omogoča branje predpomnjenih podatkov,
  ne pa spreminjanja rezervacij.
- Podatki v AsyncStorage niso dodatno šifrirani.
- Časovna veljavnost offline seje se preverja lokalno,
  brez sprotnega preverjanja žetona na strežniku.
- Odjava odstrani lokalne žetone, ne razveljavi pa nujno
  njihove veljavnosti na strežniku.
- Varnostni testi ne predstavljajo formalnega dokaza
  odsotnosti vseh možnih tekmovalnih stanj.
- Brezplačna namestitev zaledja na Render lahko povzroči
  zakasnitev prve omrežne zahteve.
- Samostojna iOS različica ni predvidena v trenutnem obsegu.
- Nadaljnji razvoj lahko vključuje potisna obvestila,
  dodatno vizualno oblikovanje in avtomatizirane mobilne teste.
