'use strict';
/* subjects.js — Subjects: saved list (My subjects), the subject picker under the timer. */

/* subject picker */
/* subjects: saved list, ordered by most recently used */
if (!Array.isArray(S.subjects)) S.subjects = [];
if (!S.exams || typeof S.exams !== 'object') S.exams = {};
if (!S.subjects.length) {
  const seen = [];
  LOG.forEach(e => {
    if (e.subj && !seen.includes(e.subj)) seen.push(e.subj);
  });
  if (S.subject && !seen.includes(S.subject)) seen.push(S.subject);
  S.subjects = seen;
  save();
}
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
function addSubject(v) {
  v = (v || '').trim().slice(0, 32);
  if (!v) return '';
  const ex = S.subjects.find(x => same(x, v));
  if (ex) return ex;
  S.subjects.push(v);
  markMeta();
  renderMySubj();
  return v;
}
function lastUsed(name) {
  for (let i = LOG.length - 1; i >= 0; i--) if (LOG[i].subj === name) return LOG[i].t;
  return 0;
}
function pickList(filter) {
  let list = S.subjects.slice().sort((a, b) => (b === S.subject) - (a === S.subject) || lastUsed(b) - lastUsed(a));
  if (filter) {
    const f = filter.trim().toLowerCase();
    if (f) list = list.filter(x => x.toLowerCase().includes(f));
  }
  return list.slice(0, 5);
}
function renderChips() {
  const typed = $('subjInput').value;
  const filter = typed && !S.subjects.some(x => same(x, typed)) ? typed : '';
  const list = pickList(filter);
  $('subjChips').innerHTML = list.length
    ? list.map(x => `<button class="${x === S.subject ? 'on' : ''}">${esc(x)}</button>`).join('')
    : S.subjects.length
      ? '<span class="empty">No match — Save adds it as a new subject.</span>'
      : '<span class="empty">Type a subject and tap Save — it’ll be added to your list.</span>';
  [...$('subjChips').querySelectorAll('button')].forEach(b => (b.onclick = () => setSubject(b.textContent)));
}
function renderMySubj() {
  $('mySubj').innerHTML = S.subjects.length
    ? S.subjects
        .map((x, i) => {
          const dl = daysLeft(S.exams[x]);
          return `<span><b class="nm" data-n="${i}" style="font-weight:600">${esc(x)}${dl !== null && dl >= 0 ? ` <i class="x">${dl}d</i>` : ''}</b><button data-i="${i}" aria-label="Remove">×</button></span>`;
        })
        .join('')
    : '<div class="empty">No subjects yet.</div>';
  $('mySubj')
    .querySelectorAll('.nm')
    .forEach(el => (el.onclick = () => openExam(S.subjects[+el.dataset.n])));
  $('mySubj')
    .querySelectorAll('button')
    .forEach(
      b =>
        (b.onclick = () => {
          const name = S.subjects[+b.dataset.i];
          S.subjects.splice(+b.dataset.i, 1);
          delete S.exams[name];
          if (S.subject === name) S.subject = '';
          markMeta();
          renderMySubj();
          renderExams();
          render(false);
        })
    );
}
const doAdd = () => {
  const v = $('addSubjInput').value;
  if (v.trim()) {
    addSubject(v);
    $('addSubjInput').value = '';
  }
};
$('addSubjBtn').onclick = doAdd;
$('addSubjInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    doAdd();
  }
  e.stopPropagation();
});
$('subjInput').addEventListener('input', renderChips);
$('subjManage').onclick = () => {
  $('subjInput').blur();
  renderStats();
  openSheet('stats');
  setTimeout(() => $('addSubjInput').scrollIntoView({ block: 'center' }), 350);
};
$('btnSubj').onclick = () => {
  $('subjInput').value = '';
  $('subjInput').placeholder = S.subject
    ? 'Current: ' + S.subject + ' — type to search or add'
    : 'Type to search or add a subject';
  renderChips();
  openSheet('subj');
  setTimeout(() => $('subjInput').focus(), 80);
};
function setSubject(v) {
  S.subject = addSubject(v);
  save();
  $('subjInput').blur();
  openSheet(false);
  render(false);
}
$('subjSave').onclick = () => {
  const v = $('subjInput').value.trim();
  if (v) setSubject(v);
  else {
    $('subjInput').blur();
    openSheet(false);
  }
};
$('subjClear').onclick = () => setSubject('');
$('subjInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    setSubject(e.target.value);
  }
  e.stopPropagation();
});
