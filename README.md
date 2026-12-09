# Õppeainete tagasiside rakendus

Mikroprojekt 1. Veebirakendus, kus õpilane annab läbitud õppeainele hinde 1–5 ja soovi korral kommentaari ning
õpetaja / kooli töötaja näeb tagasisidet ja õppeainete keskmisi hindeid.

- **User story'd ja taskid:** [`docs/USER_STORIES.md`](docs/USER_STORIES.md)
- **Testid ja tulemused:** [`docs/TESTING.md`](docs/TESTING.md)

## Käivitamine

Vaja on **Node.js 22.13+** (andmebaas kasutab Node'i sisseehitatud SQLite'i, eraldi andmebaasiserverit pole vaja).

```bash
npm install
npm run seed   # valikuline: lisab demo jaoks näidistagasiside
npm start
```

- Tagasiside vorm: <http://localhost:3000>
- Ülevaade õpetajale: <http://localhost:3000/ulevaade>

Muud käsud: `npm test` (automaattestid), `npm run dev` (taaskäivitub koodi muutmisel).
Andmebaas on failis `data/tagasiside.db`; selle kustutamine alustab tühjalt lehelt.

## Tehniline lahendus

```
Brauser (HTML / CSS / JavaScript)
        ↓  fetch, JSON
REST API (Node.js + Express)
        ↓
SQLite andmebaas (node:sqlite)
```

| Kaust / fail | Sisu |
|---|---|
| `public/` | frontend: `index.html` (vorm), `ulevaade.html` (ülevaade), `css/`, `js/` |
| `shared/validation.js` | valideerimisreeglid – **sama fail** töötab brauseris ja serveris |
| `src/app.js` | Express rakendus ja API endpoint'id |
| `src/db.js` | andmebaasi skeem, algandmed ja päringud |
| `src/server.js` | serveri käivitamine |
| `scripts/seed-demo.js` | demoandmed |
| `test/` | automaattestid (`node:test`) |

### Andmemudel

```
subjects                     feedback
--------                     --------
id    INTEGER PK  ◄───┐      id            INTEGER PK
name  TEXT UNIQUE     └───── subject_id    INTEGER FK → subjects.id
                             student_name  TEXT     1–100 märki
                             class_name    TEXT     1–20 märki
                             grade         INTEGER  1–5 (CHECK)
                             comment       TEXT     valikuline, ≤ 500 märki
                             created_at    TEXT     ISO 8601 kuupäev
```

Õppeained on eraldi tabelis, et neid saaks lisada ilma koodi muutmata ning et keskmisi saaks arvutada ka nende
õppeainete kohta, millel vastuseid veel pole. Reeglid on kontrollitud kolmes kohas: vormis (kiire tagasiside
kasutajale), API-s (ei saa mööda minna) ja andmebaasis (`CHECK` ja välisvõti).

### API

| Meetod | Aadress | Kirjeldus | Vastus |
|---|---|---|---|
| `GET` | `/api/subjects` | õppeainete nimekiri | `200` `[{ id, name }]` |
| `POST` | `/api/feedback` | uus tagasiside | `201` salvestatud kirje · `400` `{ error, errors: { väli: teade } }` |
| `GET` | `/api/feedback?subjectId=1` | tagasiside (uuemad eespool), valikuline filter | `200` `[{ id, subject, studentName, className, grade, comment, createdAt }]` |
| `GET` | `/api/stats` | vastuste arv ja keskmine õppeaine kaupa | `200` `{ subjects: [{ subjectId, subject, count, average }], total: { count, average } }` |

Serveri vea korral vastab API `500` ja `{ "error": "Serveris tekkis viga. Proovi hiljem uuesti." }`.

Näide:

```bash
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{"studentName":"Mari Maasikas","className":"10A","subjectId":1,"grade":5,"comment":"Väga hea!"}'
```

## Töövoog

Iga task tehti eraldi branch'is (`feature/TAG-…`) ja liideti `main` harusse merge commit'iga – vt `git log --graph`.

## Teadaolevad piirangud

- Ülevaate lehel pole sisselogimist (ülesandes ei nõutud); päris koolis peaks õpetaja vaade olema kaitstud.
- Sama õpilane võib sama õppeainet hinnata mitu korda.
