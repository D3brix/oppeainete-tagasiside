import { DatabaseSync } from 'node:sqlite';

export const DEFAULT_SUBJECTS = [
  'Matemaatika',
  'Eesti keel',
  'Inglise keel',
  'Vene keel',
  'Füüsika',
  'Keemia',
  'Bioloogia',
  'Ajalugu',
  'Programmeerimine',
  'Andmebaasid',
];

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS subjects (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    student_name TEXT    NOT NULL CHECK (length(student_name) BETWEEN 1 AND 100),
    class_name   TEXT    NOT NULL CHECK (length(class_name) BETWEEN 1 AND 20),
    subject_id   INTEGER NOT NULL REFERENCES subjects(id),
    grade        INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 5),
    comment      TEXT             CHECK (comment IS NULL OR length(comment) <= 500),
    created_at   TEXT    NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_feedback_subject ON feedback(subject_id);
`;

/**
 * Opens (and if needed creates) the database and returns a small repository.
 * @param {string} file path to the SQLite file, or ':memory:' for tests
 */
export function openDatabase(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);

  const { n } = db.prepare('SELECT COUNT(*) AS n FROM subjects').get();
  if (n === 0) {
    const insert = db.prepare('INSERT INTO subjects (name) VALUES (?)');
    for (const name of DEFAULT_SUBJECTS) insert.run(name);
  }

  const q = {
    subjects: db.prepare('SELECT id, name FROM subjects ORDER BY name COLLATE NOCASE'),
    subjectById: db.prepare('SELECT id, name FROM subjects WHERE id = ?'),
    insert: db.prepare(`
      INSERT INTO feedback (student_name, class_name, subject_id, grade, comment, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`),
    feedbackSelect: `
      SELECT f.id, f.subject_id AS subjectId, s.name AS subject, f.student_name AS studentName,
             f.class_name AS className, f.grade, f.comment, f.created_at AS createdAt
      FROM feedback f JOIN subjects s ON s.id = f.subject_id`,
    stats: db.prepare(`
      SELECT s.id AS subjectId, s.name AS subject, COUNT(f.id) AS count,
             ROUND(AVG(f.grade), 2) AS average
      FROM subjects s LEFT JOIN feedback f ON f.subject_id = s.id
      GROUP BY s.id
      ORDER BY (COUNT(f.id) = 0), AVG(f.grade) DESC, COUNT(f.id) DESC, s.name COLLATE NOCASE`),
    totals: db.prepare('SELECT COUNT(*) AS count, ROUND(AVG(grade), 2) AS average FROM feedback'),
  };
  const byId = db.prepare(`${q.feedbackSelect} WHERE f.id = ?`);
  const all = db.prepare(`${q.feedbackSelect} ORDER BY f.created_at DESC, f.id DESC`);
  const bySubject = db.prepare(`${q.feedbackSelect} WHERE f.subject_id = ? ORDER BY f.created_at DESC, f.id DESC`);

  // node:sqlite returns null-prototype objects; spread them into plain ones for JSON/tests.
  const plain = (row) => (row ? { ...row } : row);

  return {
    listSubjects: () => q.subjects.all().map(plain),
    getSubject: (id) => plain(q.subjectById.get(id)),

    addFeedback({ studentName, className, subjectId, grade, comment }, createdAt = new Date()) {
      const { lastInsertRowid } = q.insert.run(
        studentName, className, subjectId, grade, comment ?? null, createdAt.toISOString(),
      );
      return plain(byId.get(lastInsertRowid));
    },

    listFeedback: (subjectId) =>
      (subjectId ? bySubject.all(subjectId) : all.all()).map(plain),

    stats: () => ({
      subjects: q.stats.all().map(plain),
      total: plain(q.totals.get()),
    }),

    close: () => db.close(),
  };
}
