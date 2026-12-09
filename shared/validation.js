// Shared by the browser (form) and the server (API), so both apply the same rules.

export const LIMITS = Object.freeze({
  studentName: 100,
  className: 20,
  comment: 500,
  gradeMin: 1,
  gradeMax: 5,
});

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

/** Accepts 4, "4"; rejects 4.5, "4a", "", null. */
function toInteger(value) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : NaN;
  if (typeof value === 'string' && /^\s*-?\d+\s*$/.test(value)) return Number(value);
  return NaN;
}

/**
 * Validates a feedback submission.
 * @param {object} input raw form/request data
 * @returns {{ valid: boolean, errors: Record<string,string>, value: object }}
 *   `errors` maps field name → Estonian message; `value` is the cleaned data.
 */
export function validateFeedback(input) {
  const data = input && typeof input === 'object' ? input : {};
  const errors = {};

  const studentName = asText(data.studentName);
  if (!studentName) errors.studentName = 'Sisesta oma nimi.';
  else if (studentName.length > LIMITS.studentName)
    errors.studentName = `Nimi võib olla kuni ${LIMITS.studentName} märki.`;

  const className = asText(data.className);
  if (!className) errors.className = 'Sisesta oma klass (nt 10A).';
  else if (className.length > LIMITS.className)
    errors.className = `Klass võib olla kuni ${LIMITS.className} märki.`;

  const subjectRaw = data.subjectId;
  const subjectId = toInteger(subjectRaw);
  if (subjectRaw === undefined || subjectRaw === null || subjectRaw === '')
    errors.subjectId = 'Vali õppeaine.';
  else if (!Number.isInteger(subjectId) || subjectId < 1)
    errors.subjectId = 'Valitud õppeaine ei ole sobiv.';

  const gradeRaw = data.grade;
  const grade = toInteger(gradeRaw);
  if (gradeRaw === undefined || gradeRaw === null || gradeRaw === '')
    errors.grade = 'Vali hinne 1–5.';
  else if (!Number.isInteger(grade) || grade < LIMITS.gradeMin || grade > LIMITS.gradeMax)
    errors.grade = `Hinne peab olema täisarv ${LIMITS.gradeMin}–${LIMITS.gradeMax}.`;

  let comment = null;
  if (data.comment !== undefined && data.comment !== null) {
    if (typeof data.comment !== 'string') errors.comment = 'Kommentaar peab olema tekst.';
    else {
      const trimmed = data.comment.trim();
      if (trimmed.length > LIMITS.comment)
        errors.comment = `Kommentaar võib olla kuni ${LIMITS.comment} märki (praegu ${trimmed.length}).`;
      comment = trimmed || null;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { studentName, className, subjectId, grade, comment },
  };
}
