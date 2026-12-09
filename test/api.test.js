import { test, describe, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';

/** Starts the app on a random port; returns helpers for requests. */
async function start(repo) {
  const server = createApp({ repo }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, { method = 'GET', json, raw } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: json !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: json !== undefined ? JSON.stringify(json) : raw,
    });
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, type, body: type.includes('json') ? await res.json() : await res.text() };
  };
  return { request, close: () => new Promise((resolve) => server.close(resolve)) };
}

const valid = { studentName: 'Mari Maasikas', className: '10A', subjectId: 1, grade: 5, comment: 'Väga huvitav!' };
const post = (api, json) => api.request('/api/feedback', { method: 'POST', json });

describe('API', () => {
  let repo;
  let api;
  let mathId;
  let historyId;

  beforeEach(async () => {
    repo = openDatabase(':memory:');
    api = await start(repo);
    const subjects = repo.listSubjects();
    mathId = subjects.find((s) => s.name === 'Matemaatika').id;
    historyId = subjects.find((s) => s.name === 'Ajalugu').id;
    valid.subjectId = mathId;
  });
  afterEach(async () => { await api.close(); repo.close(); });

  test('T1: korrektne tagasiside → 201 ja salvestatud kirje', async (t) => {
    const res = await post(api, valid);
    assert.equal(res.status, 201);
    assert.equal(res.body.subject, 'Matemaatika');
    assert.equal(res.body.studentName, 'Mari Maasikas');
    assert.equal(res.body.grade, 5);
    assert.ok(!Number.isNaN(Date.parse(res.body.createdAt)), 'createdAt on kuupäev');

    const list = await api.request('/api/feedback');
    assert.equal(list.body.length, 1);
    assert.deepEqual(list.body[0], res.body);
  });

  test('T2: puuduv nimi → 400', async (t) => {
    const res = await post(api, { ...valid, studentName: '  ' });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.studentName, 'Sisesta oma nimi.');
    assert.equal((await api.request('/api/feedback')).body.length, 0, 'midagi ei salvestatud');
  });

  test('T3: puuduv klass → 400', async (t) => {
    const { className, ...rest } = valid;
    const res = await post(api, rest);
    assert.equal(res.status, 400);
    assert.match(res.body.errors.className, /Sisesta oma klass/);
  });

  test('T4: õppeaine valimata või olematu → 400', async (t) => {
    const missing = await post(api, { ...valid, subjectId: '' });
    assert.equal(missing.status, 400);
    assert.equal(missing.body.errors.subjectId, 'Vali õppeaine.');

    const unknown = await post(api, { ...valid, subjectId: 9999 });
    assert.equal(unknown.status, 400);
    assert.equal(unknown.body.errors.subjectId, 'Valitud õppeaine ei ole sobiv.');
  });

  test('T5: hinne valimata → 400', async (t) => {
    const { grade, ...rest } = valid;
    const res = await post(api, rest);
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.grade, 'Vali hinne 1–5.');
  });

  test('T6: vale hinne (0, 6, 3.5, "viis") → 400', async (t) => {
    for (const grade of [0, 6, 3.5, 'viis']) {
      const res = await post(api, { ...valid, grade });
      assert.equal(res.status, 400, `grade=${grade}`);
      assert.match(res.body.errors.grade, /täisarv 1–5/);
    }
  });

  test('T7: liiga pikk kommentaar (501 märki) → 400; 500 märki on lubatud', async (t) => {
    const tooLong = await post(api, { ...valid, comment: 'x'.repeat(501) });
    assert.equal(tooLong.status, 400);
    assert.match(tooLong.body.errors.comment, /kuni 500 märki/);

    const atLimit = await post(api, { ...valid, comment: 'x'.repeat(500) });
    assert.equal(atLimit.status, 201);
  });

  test('T8: kommentaarita tagasiside salvestub (comment = null)', async (t) => {
    const { comment, ...rest } = valid;
    const res = await post(api, rest);
    assert.equal(res.status, 201);
    assert.equal(res.body.comment, null);
  });

  test('T9: keskmised hinded õppeainete kaupa', async (t) => {
    for (const grade of [5, 4, 4]) await post(api, { ...valid, subjectId: mathId, grade });
    for (const grade of [3, 2]) await post(api, { ...valid, subjectId: historyId, grade });

    const { status, body } = await api.request('/api/stats');
    assert.equal(status, 200);
    const [first, second, third] = body.subjects;
    assert.deepEqual([first.subject, first.count, first.average], ['Matemaatika', 3, 4.33]);
    assert.deepEqual([second.subject, second.count, second.average], ['Ajalugu', 2, 2.5]);
    assert.equal(third.count, 0, 'vastusteta õppeained on lõpus');
    assert.equal(third.average, null);
    assert.deepEqual(body.total, { count: 5, average: 3.6 });
  });

  test('T10: tagasiside filtreerimine õppeaine järgi, uuemad eespool', async (t) => {
    repo.addFeedback({ ...valid, subjectId: mathId, studentName: 'Vanem' }, new Date('2026-09-01T10:00:00Z'));
    repo.addFeedback({ ...valid, subjectId: mathId, studentName: 'Uuem' }, new Date('2026-09-02T10:00:00Z'));
    repo.addFeedback({ ...valid, subjectId: historyId, studentName: 'Ajaloolane' });

    const math = await api.request(`/api/feedback?subjectId=${mathId}`);
    assert.deepEqual(math.body.map((f) => f.studentName), ['Uuem', 'Vanem']);
    assert.equal((await api.request('/api/feedback')).body.length, 3);
    assert.equal((await api.request('/api/feedback?subjectId=abc')).status, 400);
  });

  test('T11: serveri viga → 500 ja arusaadav JSON-teade', async (t) => {
    const broken = {
      ...repo,
      addFeedback: () => { throw new Error('andmebaas pole kättesaadav'); },
      stats: () => { throw new Error('andmebaas pole kättesaadav'); },
    };
    const brokenApi = await start(broken);
    t.after(() => brokenApi.close());
    const originalError = console.error;
    console.error = () => {}; // vaigista oodatud vealogi
    t.after(() => { console.error = originalError; });

    const res = await post(brokenApi, valid);
    assert.equal(res.status, 500);
    assert.equal(res.body.error, 'Serveris tekkis viga. Proovi hiljem uuesti.');
    assert.equal((await brokenApi.request('/api/stats')).status, 500);
  });

  test('T12: vigane JSON → 400, olematu API → 404', async (t) => {
    const bad = await api.request('/api/feedback', { method: 'POST', raw: '{"studentName": ' });
    assert.equal(bad.status, 400);
    assert.match(bad.body.error, /JSON/);
    const missing = await api.request('/api/olematu');
    assert.equal(missing.status, 404);
  });

  test('T13: lehed ja jagatud valideerimine serveeritakse', async (t) => {
    const home = await api.request('/');
    assert.equal(home.status, 200);
    assert.match(home.body, /Anna õppeainele tagasisidet/);
    const overview = await api.request('/ulevaade');
    assert.equal(overview.status, 200);
    assert.match(overview.body, /Tagasiside ülevaade/);
    const shared = await api.request('/shared/validation.js');
    assert.equal(shared.status, 200);
    assert.match(shared.type, /javascript/);
  });
});

describe('Andmebaas', () => {
  let dir;
  before(() => { dir = mkdtempSync(join(tmpdir(), 'tagasiside-')); });
  after(() => rmSync(dir, { recursive: true, force: true }));

  test('T14: tagasiside säilib pärast andmebaasi uuesti avamist', () => {
    const file = join(dir, 'test.db');
    const first = openDatabase(file);
    const subjectId = first.listSubjects()[0].id;
    first.addFeedback({ ...valid, subjectId });
    first.close();

    const second = openDatabase(file);
    const rows = second.listFeedback();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].studentName, 'Mari Maasikas');
    assert.equal(second.listSubjects().length, 10, 'õppeaineid ei lisata topelt');
    second.close();
  });

  test('T15: andmebaasi piirangud keelavad vigase hinde ka otse sisestades', () => {
    const repo = openDatabase(':memory:');
    const subjectId = repo.listSubjects()[0].id;
    assert.throws(() => repo.addFeedback({ ...valid, subjectId, grade: 7 }), /CHECK constraint/);
    assert.throws(() => repo.addFeedback({ ...valid, subjectId: 9999 }), /FOREIGN KEY/);
    repo.close();
  });
});
