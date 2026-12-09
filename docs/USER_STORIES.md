# Õppeainete tagasiside rakendus – User Story'd ja taskid

Mikroprojekt 1 (individuaalne, lühendatud variant). Jira projekti võti: **TAG**.
Story Point'id (Planning Poker, Fibonacci 1, 2, 3, 5, 8) on User Story'del; taskidel on ajahinnang tundides.

## Kasutajarollid

| Roll | Mida teeb |
|---|---|
| **Õpilane** | valib õppeaine, annab hinde 1–5, lisab soovi korral kommentaari ja saadab tagasiside |
| **Õpetaja / kooli töötaja** | vaatab esitatud tagasisidet, näeb õppeainete keskmisi hindeid ja võrdleb õppeaineid |

## Epicud

| Epic | Sisu | User Story'd |
|---|---|---|
| **TAG-E1** Tagasiside andmine | vorm, valideerimine, salvestamine | US1, US4 |
| **TAG-E2** Tagasiside ülevaade | tagasiside nimekiri ja õppeainete võrdlus | US2, US3 |
| **TAG-E3** Tehniline alus ja kvaliteet | projekti seadistus, andmebaas, testid, dokumentatsioon | – |

---

## US1 – Tagasiside andmine · 5 SP · Epic TAG-E1

> Õpilasena tahan hinnata läbitud õppeainet ja lisada kommentaari, et anda koolile tagasisidet.

**Acceptance criteria**

- Vormil on väljad: nimi, klass, õppeaine (valik), hinne 1–5 ja kommentaar.
- Õppeainete valik tuleb andmebaasist.
- Kommentaar ei ole kohustuslik.
- Pärast edukat saatmist näeb õpilane selget kinnitust, et tagasiside on salvestatud.
- Tagasiside säilib andmebaasis ka pärast serveri taaskäivitust.
- Vorm on kasutatav nii arvutis kui telefonis.

**Taskid**

| Võti | Task | Hinnang (h) |
|---|---|---|
| TAG-1 | Projekti seadistus: repo, Node + Express, kaustastruktuur | 1 |
| TAG-2 | Andmemudel: tabelid `subjects` ja `feedback`, õppeainete algandmed | 2 |
| TAG-3 | Vormi HTML struktuur ja stiil (nimi, klass, õppeaine, kommentaar) | 2 |
| TAG-4 | Hinde valik 1–5 (ligipääsetavad raadionupud) | 1 |
| TAG-5 | `GET /api/subjects` ja õppeainete laadimine vormi | 1 |
| TAG-6 | `POST /api/feedback`: tagasiside salvestamine andmebaasi | 2 |
| TAG-7 | Eduka saatmise kinnitusvaade + „Anna uus tagasiside“ | 1 |

## US4 – Vigade vältimine · 3 SP · Epic TAG-E1

> Õpilasena tahan saada teada, kui mõni vajalik väli on täitmata või vigane, et saaksin enne saatmist oma sisestuse parandada.

**Acceptance criteria**

- Nimi, klass, õppeaine ja hinne on kohustuslikud.
- Hinne peab olema täisarv 1–5; kommentaar on kuni 500 märki.
- Iga vigase välja juures on arusaadav veateade, mis ütleb, mida parandada.
- Vormi kohal on kokkuvõte vigadest ja fookus liigub esimesele vigasele väljale.
- Sama valideerimine kehtib ka serveris (vigane päring → `400` koos väljapõhiste vigadega).
- Kui server ei vasta või tekib serveri viga, näeb kasutaja teadet ja sisestatud andmed ei kao.

**Taskid**

| Võti | Task | Hinnang (h) |
|---|---|---|
| TAG-8 | Jagatud valideerimismoodul (kasutavad nii brauser kui server) | 2 |
| TAG-9 | Kliendipoolne valideerimine, veateated väljade juures, vigade kokkuvõte | 2 |
| TAG-10 | Serveripoolne valideerimine + õppeaine olemasolu kontroll | 1 |
| TAG-11 | Serveri/võrgu vea käsitlemine vormis | 1 |
| TAG-12 | Kommentaari märgiloendur (x / 500) | 1 |

## US2 – Tagasiside vaatamine · 3 SP · Epic TAG-E2

> Õpetajana tahan näha õpilaste antud hinnanguid ja kommentaare, et saada ülevaade õppeaine kohta antud tagasisidest.

**Acceptance criteria**

- Ülevaates on iga tagasiside kohta näha: õppeaine, õpilase nimi, klass, hinne, kommentaar ja kuupäev.
- Uuemad tagasisided on eespool.
- Tagasisidet saab filtreerida õppeaine järgi.
- Kui tagasisidet pole, kuvatakse tühja oleku teade.

**Taskid**

| Võti | Task | Hinnang (h) |
|---|---|---|
| TAG-13 | `GET /api/feedback` (valikuline filter `?subjectId=`) | 1 |
| TAG-14 | Ülevaate lehe tagasiside tabel + kuupäeva vormindus (et-EE) | 2 |
| TAG-15 | Õppeaine filter ja tühja oleku teade | 1 |

## US3 – Tulemuste võrdlemine · 3 SP · Epic TAG-E2

> Kooli töötajana tahan näha õppeainete keskmiseid hinnanguid, et võrrelda õppeainete tulemusi.

**Acceptance criteria**

- Tabelis on iga õppeaine kohta: õppeaine, vastuste arv ja keskmine hinne (1 komakoht).
- Õppeained on järjestatud keskmise hinde järgi; ilma vastusteta õppeained on lõpus.
- Keskmist on lihtne võrrelda (visuaalne riba 1–5 skaalal).
- Kokkuvõttes on kõigi vastuste arv ja üldine keskmine.

**Taskid**

| Võti | Task | Hinnang (h) |
|---|---|---|
| TAG-16 | `GET /api/stats` (vastuste arv ja keskmine õppeaine kaupa) | 1 |
| TAG-17 | Keskmiste tabel ja võrdlusribad | 2 |
| TAG-18 | Kokkuvõtte kaardid (vastuseid kokku, üldine keskmine) | 1 |

## Tehniline alus ja kvaliteet · Epic TAG-E3

| Võti | Task | Hinnang (h) |
|---|---|---|
| TAG-19 | Automaattestid: valideerimine + API (kõik ülesandes nõutud juhud) | 3 |
| TAG-20 | Testide dokumenteerimine (`docs/TESTING.md`) | 1 |
| TAG-21 | README: käivitamine, API, andmemudel | 1 |

---

## Sprindiplaan

| Sprint | Sprint Goal | Sisu |
|---|---|---|
| **Sprint 1** | Kavandada rakendus ja valmis saada tagasiside andmise põhifunktsionaalsus | TAG-1 … TAG-12 (US1, US4) |
| **Sprint 2** | Viia rakendus töötava full-stack lahenduseni ning võimaldada tagasisidet vaadata | TAG-13 … TAG-18 (US2, US3) |
| **Sprint 3** | Testimine ja demo ettevalmistus | TAG-19 … TAG-21 |

**Kokku:** 4 User Story't (14 SP), 21 taski (~30 h).

## Definition of Done

- funktsionaalsus töötab ja acceptance criteria on täidetud;
- lahendus on testitud (`npm test` läbib);
- kood on GitHubis, tehtud eraldi branch'is ja liidetud `main` harusse;
- Jira task on uuendatud;
- vajalik dokumentatsioon on olemas.
