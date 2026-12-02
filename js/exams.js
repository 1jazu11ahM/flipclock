'use strict';
/* exams.js — Exam countdowns: exam date per subject, countdown cards. */

/* ---------- exam countdowns ---------- */
function daysLeft(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y) return null;
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - a) / 864e5);
}
let examSubj = null;
function openExam(name) {
  examSubj = name;
  $('examTitle').textContent = name + ' exam date';
  $('examDate').value = S.exams[name] || '';
  $('examRemove').classList.toggle('hidden', !S.exams[name]);
  openSheet('exam');
}
const backToStats = () => {
  $('examDate').blur();
  renderStats();
  openSheet('stats');
};
$('examSave').onclick = () => {
  const v = $('examDate').value;
  if (v) S.exams[examSubj] = v;
  else delete S.exams[examSubj];
  markMeta();
  renderMySubj();
  render(false);
  backToStats();
};
$('examRemove').onclick = () => {
  delete S.exams[examSubj];
  markMeta();
  renderMySubj();
  render(false);
  backToStats();
};
$('examCancel').onclick = backToStats;
function renderExams() {
  const list = Object.entries(S.exams)
    .filter(([k, v]) => S.subjects.includes(k))
    .map(([k, v]) => [k, v, daysLeft(v)])
    .filter(x => x[2] !== null && x[2] >= 0)
    .sort((a, b) => a[2] - b[2]);
  $('examWrap').classList.toggle('hidden', !list.length);
  const wk = Date.now() - 7 * 864e5;
  $('exams').innerHTML = list
    .map(([k, v, dl]) => {
      const tot = LOG.reduce((a, e) => a + (e.subj === k ? e.s : 0), 0),
        week = LOG.reduce((a, e) => a + (e.subj === k && e.t >= wk ? e.s : 0), 0);
      const [y, m, d] = v.split('-').map(Number),
        dt = new Date(y, m - 1, d);
      return `<div class="exam ${dl <= 7 ? 'soon' : ''}" data-k="${esc(k)}"><div class="d"><b>${dl === 0 ? '!' : dl}</b><small>${dl === 0 ? 'today' : dl === 1 ? 'day' : 'days'}</small></div><div class="i"><b>${esc(k)}</b><span>${WD[dt.getDay()]}, ${MONTHS[m - 1].slice(0, 3)} ${d} · ${fmt(tot)} studied · ${fmt(week)} this week</span></div></div>`;
    })
    .join('');
  $('exams')
    .querySelectorAll('.exam')
    .forEach(el => (el.onclick = () => openExam(el.dataset.k)));
}
