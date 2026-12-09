# Testimine

Testitud: 09.12.2026 · Node 24 · Chromium (Playwright), lauaarvuti (1280 px) ja telefoni (390 px) vaade.

## Automaattestid

Käivitamine: `npm test` → **25 testi, 25 läbitud, 0 ebaõnnestunud.**

| Fail | Mida testib |
|---|---|
| `test/validation.test.js` (V1–V10) | jagatud valideerimismoodul, mida kasutavad nii vorm kui server |
| `test/api.test.js` (T1–T15) | REST API, andmebaas ja vigade käsitlemine (mälus olev SQLite) |

## Ülesandes nõutud testjuhud

| # | Testjuht | Sisend | Oodatud tulemus | Automaattest | Käsitsi (brauser) | Tulemus |
|---|---|---|---|---|---|---|
| 1 | Korrektne tagasiside | nimi, klass, õppeaine, hinne 4, kommentaar | `201`, kinnitusvaade „Aitäh! Tagasiside on salvestatud.“ koos kokkuvõttega | T1, V1 | ✔ | ✅ |
| 2 | Puuduv nimi | nimi tühi / ainult tühikud | `400`, välja juures „Sisesta oma nimi.“, vigade kokkuvõte, fookus nimeväljal | T2, V3 | ✔ | ✅ |
| 3 | Puuduv klass | klass tühi | `400`, „Sisesta oma klass (nt 10A).“ | T3, V4 | ✔ | ✅ |
| 4 | Õppeaine valimata | õppeaine valimata / olematu id 9999 | `400`, „Vali õppeaine.“ / „Valitud õppeaine ei ole sobiv.“ | T4, V5 | ✔ | ✅ |
| 5 | Hinne valimata | hinne puudub | `400`, „Vali hinne 1–5.“ | T5, V6 | ✔ | ✅ |
| 6 | Vale hinne | 0, 6, 3.5, „viis“ | `400`, „Hinne peab olema täisarv 1–5.“; andmebaasi `CHECK` keelab ka otse sisestamise | T6, V7, T15 | – (vormis saab valida ainult 1–5) | ✅ |
| 7 | Liiga pikk kommentaar | 501 märki (500 on lubatud) | `400`, „Kommentaar võib olla kuni 500 märki (praegu 501).“; loendur muutub punaseks | T7, V8 | ✔ | ✅ |
| 8 | Edukas salvestamine | korrektne tagasiside | kirje on andmebaasis, näha ülevaates ja säilib pärast andmebaasi uuesti avamist | T1, T14 | ✔ | ✅ |
| 9 | Serveri / API viga | andmebaas viskab vea; võrguühendus katkeb | `500` + „Serveris tekkis viga. Proovi hiljem uuesti.“; vormis on teade ja sisestatud andmed jäävad alles | T11, T12 | ✔ (päring katkestati Playwrightiga) | ✅ |

## Lisatestid

| Testjuht | Automaattest | Tulemus |
|---|---|---|
| Kommentaar ei ole kohustuslik (`comment = null`) | T8, V2 | ✅ |
| Õppeainete keskmised, vastuste arv, järjestus, üldine keskmine | T9 | ✅ |
| Tagasiside filtreerimine õppeaine järgi, uuemad eespool | T10 | ✅ |
| Vigane JSON → `400`, olematu API aadress → `404` | T12 | ✅ |
| Lehed ja jagatud valideerimine serveeritakse | T13 | ✅ |
| Liiga pikk nimi (> 100) ja klass (> 20) | V9 | ✅ |
| Tühja vormi saatmisel kuvatakse kõik kohustuslike väljade vead korraga | V10 | ✅ |
| Andmebaasi välisvõti keelab olematu õppeaine | T15 | ✅ |

## Käsitsi testitud kasutajaliides

| Kontroll | Tulemus |
|---|---|
| Tühja vormi saatmine: vead väljade juures + kokkuvõte, fookus esimesel vigasel väljal | ✅ |
| Pärast esimest katset kaovad veateated parandamise ajal | ✅ |
| „Anna uus tagasiside“ jätab nime ja klassi alles | ✅ |
| Ülevaade: kokkuvõtte kaardid, võrdlustabel ribadega, tagasiside tabel | ✅ |
| Võrdlustabeli real klõpsamine filtreerib tagasiside | ✅ |
| Telefoni vaade (390 px): vorm, võrdlustabel ja tagasiside kaartidena | ✅ |
| Brauseri konsoolis pole vigu (v.a tahtlikult tekitatud serveri vead) | ✅ |
