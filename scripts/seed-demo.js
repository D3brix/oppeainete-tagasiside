// Fills the database with sample feedback for the demo: `npm run seed`.
// Adds rows on every run; delete data/tagasiside.db to start over.
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../src/db.js';

const DB_FILE = process.env.DB_FILE || fileURLToPath(new URL('../data/tagasiside.db', import.meta.url));
const repo = openDatabase(DB_FILE);

const names = ['Mari Maasikas', 'Jaan Tamm', 'Liis Kask', 'Karl Saar', 'Anna Lepp', 'Oskar Mets', 'Kertu Rebane', 'Rasmus Kuusk', 'Laura Põld', 'Markus Org'];
const classes = ['10A', '10B', '11A', '11B', '12A'];
const comments = {
  high: ['Väga huvitav ja hästi selgitatud.', 'Praktilised ülesanded olid toredad.', 'Õpetaja aitas alati, kui küsisin.', null],
  mid: ['Kohati liiga kiire tempo.', 'Rohkem näiteid oleks hea.', 'Okei, aga kodutöid oli palju.', null],
  low: ['Väga raske oli kaasas püsida.', 'Materjal oli segane.', null],
};
// Typical average per subject so the comparison is interesting.
const profile = {
  Matemaatika: 4.3, 'Eesti keel': 4.0, 'Inglise keel': 4.4, 'Vene keel': 4.6, Füüsika: 3.4,
  Keemia: 3.1, Bioloogia: 4.1, Ajalugu: 3.8, Programmeerimine: 4.7, Andmebaasid: 3.9,
};

let seed = 42;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (list) => list[Math.floor(random() * list.length)];

let added = 0;
for (const subject of repo.listSubjects()) {
  const target = profile[subject.name] ?? 4;
  const count = 8 + Math.floor(random() * 12);
  for (let i = 0; i < count; i++) {
    const grade = Math.min(5, Math.max(1, Math.round(target + (random() - 0.5) * 2.4)));
    const tone = grade >= 4 ? 'high' : grade === 3 ? 'mid' : 'low';
    const daysAgo = Math.floor(random() * 30);
    const createdAt = new Date(Date.now() - daysAgo * 86_400_000 - Math.floor(random() * 36_000_000));
    repo.addFeedback(
      { studentName: pick(names), className: pick(classes), subjectId: subject.id, grade, comment: pick(comments[tone]) },
      createdAt,
    );
    added++;
  }
}
repo.close();
console.log(`Lisatud ${added} näidistagasisidet → ${DB_FILE}`);
