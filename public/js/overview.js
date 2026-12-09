const statsBody = document.getElementById('stats-body');
const feedbackBody = document.getElementById('feedback-body');
const filter = document.getElementById('subject-filter');
const loadError = document.getElementById('load-error');

const avgFormat = new Intl.NumberFormat('et-EE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('et-EE', { dateStyle: 'short', timeStyle: 'short' });

function cell(content, { label, className, colSpan } = {}) {
  const td = document.createElement('td');
  if (content instanceof Node) td.append(content);
  else td.textContent = content;
  if (label) td.dataset.label = label;
  if (className) td.className = className;
  if (colSpan) td.colSpan = colSpan;
  return td;
}

function emptyRow(text, colSpan) {
  const tr = document.createElement('tr');
  tr.append(cell(text, { className: 'empty', colSpan }));
  return tr;
}

function gradePill(grade) {
  const span = document.createElement('span');
  span.className = `grade-pill g${grade}`;
  span.textContent = grade;
  return span;
}

function bar(average) {
  const wrap = document.createElement('div');
  wrap.className = 'bar';
  if (average < 3) wrap.classList.add('low');
  else if (average < 4) wrap.classList.add('mid');
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', `Keskmine ${avgFormat.format(average)} viiest`);
  const fill = document.createElement('span');
  fill.style.width = `${(average / 5) * 100}%`;
  wrap.append(fill);
  return wrap;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function showError(message) {
  loadError.textContent = message;
  loadError.hidden = !message;
}

function renderStats({ subjects, total }) {
  document.getElementById('total-count').textContent = total.count;
  document.getElementById('total-average').textContent = total.count ? avgFormat.format(total.average) : '–';
  document.getElementById('rated-subjects').textContent = subjects.filter((s) => s.count > 0).length;

  statsBody.replaceChildren(
    ...subjects.map((s) => {
      const tr = document.createElement('tr');
      tr.className = 'clickable';
      tr.dataset.subjectId = s.subjectId;
      tr.tabIndex = 0;
      tr.title = `Näita õppeaine „${s.subject}“ tagasisidet`;
      tr.append(
        cell(s.subject, { label: 'Õppeaine' }),
        cell(String(s.count), { label: 'Vastuseid', className: 'num' }),
        cell(s.count ? avgFormat.format(s.average) : '–', { label: 'Keskmine', className: 'num' }),
        cell(s.count ? bar(s.average) : '', { className: 'bar-cell' }),
      );
      const select = () => {
        filter.value = String(s.subjectId);
        loadFeedback();
        document.getElementById('feedback-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      tr.addEventListener('click', select);
      tr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
      return tr;
    }),
  );

  const current = filter.value;
  filter.replaceChildren(
    new Option('Kõik õppeained', ''),
    ...[...subjects]
      .sort((a, b) => a.subject.localeCompare(b.subject, 'et'))
      .map((s) => new Option(`${s.subject} (${s.count})`, String(s.subjectId))),
  );
  filter.value = current;
}

function markSelected() {
  for (const tr of statsBody.querySelectorAll('tr[data-subject-id]')) {
    tr.classList.toggle('selected', tr.dataset.subjectId === filter.value);
  }
}

async function loadFeedback() {
  markSelected();
  const url = filter.value ? `/api/feedback?subjectId=${encodeURIComponent(filter.value)}` : '/api/feedback';
  try {
    const items = await getJson(url);
    if (!items.length) {
      feedbackBody.replaceChildren(emptyRow(filter.value ? 'Sellele õppeainele pole veel tagasisidet.' : 'Tagasisidet pole veel antud.', 6));
      return;
    }
    feedbackBody.replaceChildren(
      ...items.map((f) => {
        const tr = document.createElement('tr');
        const time = document.createElement('time');
        time.dateTime = f.createdAt;
        time.textContent = dateFormat.format(new Date(f.createdAt));
        tr.append(
          cell(time, { label: 'Kuupäev', className: 'muted' }),
          cell(f.subject, { label: 'Õppeaine' }),
          cell(f.studentName, { label: 'Õpilane' }),
          cell(f.className, { label: 'Klass' }),
          cell(gradePill(f.grade), { label: 'Hinne', className: 'num' }),
          cell(f.comment ?? '–', { label: 'Kommentaar', className: f.comment ? 'comment-cell' : 'comment-cell muted' }),
        );
        return tr;
      }),
    );
  } catch {
    feedbackBody.replaceChildren(emptyRow('Tagasiside laadimine ebaõnnestus.', 6));
    showError('Andmete laadimine ebaõnnestus. Kontrolli, kas server töötab, ja värskenda lehte.');
  }
}

filter.addEventListener('change', loadFeedback);

try {
  renderStats(await getJson('/api/stats'));
} catch {
  statsBody.replaceChildren(emptyRow('Statistika laadimine ebaõnnestus.', 4));
  showError('Andmete laadimine ebaõnnestus. Kontrolli, kas server töötab, ja värskenda lehte.');
}
loadFeedback();
