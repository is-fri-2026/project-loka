# Project Proposal

## Problem

Stanovalci v študentskem domu težko usklajujejo uporabo skupnih prostorov in opreme, kot so pralni stroji, učilnice, fitnes, skupni prostori in kuhinje. Ker nimajo enotnega sistema za pregled razpoložljivosti in rezervacijo, prihaja do čakanja, prekrivanja uporabe in nesporazumov med stanovalci.

DomBook bo omogočal pregled razpoložljivosti prostorov in opreme ter rezervacijo časovnih terminov. Upraviteljem bo omogočal upravljanje prostorov, opreme, rezervacij in obdobij vzdrževanja, v katerih posamezni viri niso na voljo. 

## Users and roles
| Role      | Description | What they can do |
|-----------|-------------|------------------|
|Student    |Stanovalec v studentskem domu |Pregleduje razpoložljivost prostorov in opreme, ustvarja in preklicuje svoje rezervacije. |
|Upravitelj |Upravitelj studentskega doma |Dodaja, ureja in odstranjuje vire, upravlja vse rezervacije ter določa obdobja vzdrževanja. |

## User stories

Format: *As a <role>, I want <goal>, so that <benefit>.* Priority: **M**ust / **S**hould / **C**ould / **W**on't.
Create a GitHub issue for each story (use the "User story" issue template) and link it here.

| # | Story | Priority | Milestone | Issue |
|---|-------|----------|-----------|-------|
| 1 |Kot stanovalec želim pregledati vse razpoložljive prostore in opremo, da lahko izberem primeren vir. |M |midterm |#5 |
| 2 |Kot stanovalec želim preveriti proste termine posameznega vira, da lahko načrtujem njegovo uporabo. |M |midterm |#6 |
| 3 | Kot stanovalec želim rezervirati prost termin za izbrani vir, da si zagotovim njegovo uporabo.| M|midterm |#7 |
| 4 |Kot stanovalec želim preklicati svojo rezervacijo, da sprostim termin, ki ga ne potrebujem več. | M| midterm|#8 |
| 5 |Kot upravitelj želim dodajati, urejati in odstranjevati prostore ter opremo, da lahko upravljam vire v študentskem domu. |M |midterm |#9 |
| 6 |Kot upravitelj želim določiti obdobja vzdrževanja posameznega vira, da ga stanovalci v tem času ne morejo rezervirati. |M | final|#11 |
| 7 |Kot stanovalec želim pregledati svoje prihodnje in pretekle rezervacije, da imam pregled nad svojo uporabo virov. |S |midterm | #12|
| 8 |Kot stanovalec želim prejeti obvestilo o prihajajoči rezervaciji, da ne pozabim na rezerviran termin. |S |final |#13 |
| 9 |Kot stanovalec želim rezervirati termin v skupini z drugimi stanovalci, da lahko skupaj uporabljamo učilnico ali fitnes. |C | | |
| 10 |Kot stanovalec želim imeti možnost klepetanja z drugimi uporabniki. |W | | |
| 11 |Kot stanovalec želim javno ocenjevati druge stanovalce. |W | | |


### Acceptance criteria
Pogoji za sprejem vseh uporabniških zgodb so zapisani v pripadajočih GitHub Issues.
Vsaka zgodba Must vsebuje uspešni in neuspešni scenarij v obliki Given–When–Then.

## Mobile app use case
Stanovalec lahko ob prihodu do prostora ali opreme s telefonom skenira QR-kodo, ki se nahaja na posameznem viru. Mobilna aplikacija na podlagi QR-kode prepozna vir in prikaže njegovo razpoložljivost ter proste termine. Stanovalec lahko nato neposredno prek mobilne aplikacije izbere in rezervira želeni termin. To omogoča hitro preverjanje razpoložljivosti in rezervacijo brez ročnega iskanja vira v sistemu.
## AI features
- **LLM feature:** Student v naravnem jeziku opiše, kateri prostor ali opremo želi rezervirati in kdaj. LLM njegovo zahtevo pretvori v strukturirane podatke, kot so vrsta vira, datum in časovni termin, ki jih sistem uporabi za iskanje prostih terminov.
- **Agent task:** **Agent task:** Agent na podlagi uporabnikove zahteve prek API-ja poišče razpoložljive pralne stroje in njihove proste termine, uporabniku predstavi najprimernejšo možnost ter po njegovi potrditvi prek API-ja ustvari rezervacijo.

## Plan

| Milestone | Stories / features |
|-----------|--------------------|
| Midterm (week 7) | M1: Pregled vseh virov, M2: Pregled prostih terminov, M3: Ustvarjanje rezervacije, M4: Preklic rezervacije, S7: Pregled svojih rezervacij. Osnovna podatkovna baza, REST API, spletna aplikacija, prijava in uporabniške vloge. |
| Final (week 12) | M5: Upravljanje prostorov in opreme, M6: Upravljanje vzdrževanja, S8: Obvestila o prihajajočih rezervacijah. Mobilna aplikacija s QR-kodami, LLM-funkcionalnost, AI-agent in oblačna namestitev. |

## Risks
-Težave pri preverjanju razpoložljivosti in preprečevanju prekrivanja rezervacij.->Pravočasno določimo poslovna pravila in pripravimo teste za preverjanje časovnih prekrivanj.
-Neizkušnost z razvijanjem spletnih aplikacij.->Začnemo z enostavnejšimi primeri.
-Težave pri povezovanju LLM in AI-agenta z našim API-jem.->Najprej razvijemo in preizkusimo API, nato postopoma dodamo AI-funkcionalnosti.