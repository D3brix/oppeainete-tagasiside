import { validateFeedback, LIMITS } from '/shared/validation.js';

const FIELDS = ['studentName', 'className', 'subjectId', 'grade', 'comment'];
const LABELS = { studentName: 'Nimi', className: 'Klass', subjectId: 'Õppeaine', grade: 'Hinne', comment: 'Kommentaar' };

const form = document.getElementById('feedback-form');
const subjectSelect = document.getElementById('subjectId');
const submitBtn = document.getElementById('submit-btn');
const summary = document.getElementById('error-summary');
const serverError = document.getElementById('server-error');
const comment = document.getElementById('comment');
const counter = document.getElementById('comment-counter');
const formView = document.getElementById('form-view');
const successView = document.getElementById('success-view');

let attempted = false; // live re-validation only after the first submit attempt

// The element that carries aria-invalid and receives focus for each field.
const control = (name) =>
  name === 'grade' ? document.getElementById('grade-field') : form.elements.namedItem(name);
const focusTarget = (name) =>
  name === 'grade' ? form.querySelector('input[name="grade"]') : form.elements.namedItem(name);

function readForm() {
  const data = new FormData(form);
  return {
    studentName: data.get('studentName') ?? '',
    className: data.get('className') ?? '',
    subjectId: data.get('subjectId') ?? '',
    grade: data.get('grade') ?? '',
    comment: data.get('comment') ?? '',
  };
}

function showFieldErrors(errors) {
  for (const name of FIELDS) {
    const message = errors[name] ?? '';
    document.getElementById(`${name}-error`).textContent = message;
    const el = control(name);
    if (message) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
}

function showSummary(errors) {
  const names = FIELDS.filter((n) => errors[n]);
  const list = summary.querySelector('ul');
  list.replaceChildren(
    ...names.map((name) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${focusTarget(name).id || name}`;
      a.textContent = `${LABELS[name]}: ${errors[name]}`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        focusTarget(name).focus();
      });
      li.append(a);
      return li;
    }),
  );
  summary.hidden = names.length === 0;
  return names;
}

function showServerError(message) {
  serverError.textContent = message;
  serverError.hidden = !message;
  if (message) serverError.focus();
}

function updateCounter() {
  const length = comment.value.trim().length;
  counter.textContent = `${length} / ${LIMITS.comment}`;
  counter.classList.toggle('over', length > LIMITS.comment);
}

async function loadSubjects() {
  try {
    const res = await fetch('/api/subjects');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const subjects = await res.json();
    subjectSelect.replaceChildren(
      new Option('Vali õppeaine', ''),
      ...subjects.map((s) => new Option(s.name, String(s.id))),
    );
  } catch {
    subjectSelect.replaceChildren(new Option('Õppeaineid ei õnnestunud laadida', ''));
    showServerError('Õppeainete laadimine ebaõnnestus. Kontrolli ühendust ja värskenda lehte.');
  }
}

function showSuccess(saved) {
  const rows = [
    ['Õppeaine', saved.subject],
    ['Nimi', saved.studentName],
    ['Klass', saved.className],
    ['Hinne', String(saved.grade)],
  ];
  if (saved.comment) rows.push(['Kommentaar', saved.comment]);
  document.getElementById('success-summary').replaceChildren(
    ...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      return [dt, dd];
    }),
  );
  formView.hidden = true;
  successView.hidden = false;
  successView.focus();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  attempted = true;
  showServerError('');

  const { valid, errors, value } = validateFeedback(readForm());
  showFieldErrors(errors);
  if (!valid) {
    const names = showSummary(errors);
    focusTarget(names[0]).focus();
    return;
  }
  showSummary({});

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saadan…';
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    const body = await res.json().catch(() => ({}));

    if (res.status === 201) {
      showSuccess(body);
    } else if (res.status === 400 && body.errors) {
      showFieldErrors(body.errors);
      const names = showSummary(body.errors);
      if (names.length) focusTarget(names[0]).focus();
    } else {
      showServerError(body.error || 'Serveris tekkis viga. Sinu vastus on alles – proovi mõne hetke pärast uuesti.');
    }
  } catch {
    showServerError('Serveriga ei saanud ühendust. Sinu vastus on alles – kontrolli internetiühendust ja proovi uuesti.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Saada tagasiside';
  }
});

// After the first attempt, fix errors live as the student corrects them.
form.addEventListener('input', (event) => {
  if (event.target === comment) updateCounter();
  if (!attempted) return;
  const { errors } = validateFeedback(readForm());
  showFieldErrors(errors);
  if (!summary.hidden) showSummary(errors);
});

// "Give new feedback" keeps name and class, so rating another subject is quick.
document.getElementById('again-btn').addEventListener('click', () => {
  const { studentName, className } = readForm();
  form.reset();
  form.elements.namedItem('studentName').value = studentName;
  form.elements.namedItem('className').value = className;
  attempted = false;
  showFieldErrors({});
  updateCounter();
  successView.hidden = true;
  formView.hidden = false;
  subjectSelect.focus();
});

updateCounter();
loadSubjects();
