import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateFeedback, LIMITS } from '../shared/validation.js';

const ok = { studentName: 'Mari Maasikas', className: '10A', subjectId: 1, grade: 5, comment: 'Väga hea aine!' };

test('V1: korrektne tagasiside on kehtiv ja andmed puhastatakse', () => {
  const r = validateFeedback({ ...ok, studentName: '  Mari Maasikas  ', subjectId: '1', grade: '5' });
  assert.equal(r.valid, true);
  assert.deepEqual(r.errors, {});
  assert.deepEqual(r.value, { ...ok, subjectId: 1, grade: 5 });
});

test('V2: kommentaar ei ole kohustuslik', () => {
  for (const comment of [undefined, null, '', '   ']) {
    const r = validateFeedback({ ...ok, comment });
    assert.equal(r.valid, true, `comment=${JSON.stringify(comment)}`);
    assert.equal(r.value.comment, null);
  }
});

test('V3: puuduv nimi', () => {
  for (const studentName of [undefined, '', '   ']) {
    const r = validateFeedback({ ...ok, studentName });
    assert.equal(r.valid, false);
    assert.equal(r.errors.studentName, 'Sisesta oma nimi.');
  }
});

test('V4: puuduv klass', () => {
  const r = validateFeedback({ ...ok, className: '' });
  assert.equal(r.valid, false);
  assert.match(r.errors.className, /Sisesta oma klass/);
});

test('V5: õppeaine valimata või vigane', () => {
  assert.equal(validateFeedback({ ...ok, subjectId: '' }).errors.subjectId, 'Vali õppeaine.');
  assert.equal(validateFeedback({ ...ok, subjectId: undefined }).errors.subjectId, 'Vali õppeaine.');
  assert.match(validateFeedback({ ...ok, subjectId: 'abc' }).errors.subjectId, /ei ole sobiv/);
  assert.match(validateFeedback({ ...ok, subjectId: 0 }).errors.subjectId, /ei ole sobiv/);
});

test('V6: hinne valimata', () => {
  const r = validateFeedback({ ...ok, grade: '' });
  assert.equal(r.errors.grade, 'Vali hinne 1–5.');
});

test('V7: vale hinne (0, 6, 4.5, tekst)', () => {
  for (const grade of [0, 6, -1, 4.5, '4.5', 'viis', '6']) {
    const r = validateFeedback({ ...ok, grade });
    assert.equal(r.valid, false, `grade=${JSON.stringify(grade)}`);
    assert.match(r.errors.grade, /täisarv 1–5/);
  }
  for (const grade of [1, 2, 3, 4, 5, '3']) assert.equal(validateFeedback({ ...ok, grade }).valid, true);
});

test('V8: liiga pikk kommentaar; piirväärtus on lubatud', () => {
  assert.equal(validateFeedback({ ...ok, comment: 'a'.repeat(LIMITS.comment) }).valid, true);
  const r = validateFeedback({ ...ok, comment: 'a'.repeat(LIMITS.comment + 1) });
  assert.equal(r.valid, false);
  assert.match(r.errors.comment, /kuni 500 märki \(praegu 501\)/);
});

test('V9: liiga pikk nimi ja klass', () => {
  const r = validateFeedback({ ...ok, studentName: 'x'.repeat(101), className: 'x'.repeat(21) });
  assert.match(r.errors.studentName, /kuni 100/);
  assert.match(r.errors.className, /kuni 20/);
});

test('V10: tühi sisend annab kõik kohustuslike väljade vead korraga', () => {
  const r = validateFeedback(undefined);
  assert.deepEqual(Object.keys(r.errors).sort(), ['className', 'grade', 'studentName', 'subjectId']);
});
