'use strict';
/* stats.js — Stats panel: today's ring, week chart, streak, subjects breakdown, recent sessions, reset. */

/* stats panel */
function renderStats() {
  const now = Date.now(),
    todayK = dayKey(now),
    goal = S.goal * 60;
  const today = secsOn(todayK);
  $('ringVal').textContent = fmt(today);
  $('ringGoal').textContent = 'of ' + fmt(goal) + ' goal';
  $('ringArc').style.strokeDashoffset = (326.7 * (1 - Math.min(1, today / goal))).toFixed(1);
  $('ringMsg').textContent =
    today >= goal ? 'Goal reached 🎉' : today > 0 ? fmt(goal - today) + ' to go' : "Let's get started";
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  const vals = days.map(d => secsOn(dayKey(d)));
  const max = Math.max(goal, ...vals);
  $('week').innerHTML = days
    .map(
      (d, i) =>
        `<div><small>${vals[i] ? fmt(vals[i]) : ''}</small><i class="${vals[i] >= goal ? 'goal' : ''} ${i === 6 ? 'today' : ''}" style="height:${Math.max(3, (100 * vals[i]) / max).toFixed(1)}%"></i><em>${i === 6 ? 'Today' : WD[d.getDay()]}</em></div>`
    )
    .join('');
  $('stWeek').textContent = fmt(vals.reduce((a, b) => a + b, 0));
  $('stTotal').textContent = fmt(LOG.reduce((a, e) => a + e.s, 0) + Math.floor(focusElapsed() / 1000));
  $('stSessions').textContent = LOG.filter(e => dayKey(e.t) === todayK).length;
  let streak = 0;
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (secsOn(dayKey(d)) < goal) d.setDate(d.getDate() - 1);
  while (secsOn(dayKey(d)) >= goal) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  $('stStreak').textContent = streak + (streak === 1 ? ' day' : ' days');
  const since = days[0].getTime() - 12 * 3600e3,
    by = {};
  LOG.filter(e => e.t >= since).forEach(e => {
    const k = e.subj || 'No subject';
    by[k] = (by[k] || 0) + e.s;
  });
  const arr = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const top = arr.length ? arr[0][1] : 1;
  $('subjects').innerHTML = arr.length
    ? arr
        .map(
          ([k, v]) =>
            `<div class="subjrow"><span>${esc(k)}</span><i style="width:${((100 * v) / top).toFixed(1)}%"></i><b>${fmt(v)}</b></div>`
        )
        .join('')
    : '<div class="empty">No sessions yet this week.</div>';
  const rec = LOG.slice(-12).reverse();
  $('log').innerHTML = rec.length
    ? rec
        .map(e => {
          const t = new Date(e.t);
          const isToday = dayKey(e.t) === todayK;
          return `<div class="ent" data-id="${e.id}"><div class="top"><span>${isToday ? 'Today' : WD[t.getDay()] + ' ' + MONTHS[t.getMonth()].slice(0, 3) + ' ' + t.getDate()} · ${t.getHours() % 12 || 12}:${two(t.getMinutes())} ${t.getHours() < 12 ? 'am' : 'pm'}</span><span>${esc(e.subj || '—')}</span><b>${fmt(e.s)}</b></div>${e.note ? `<div class="note">${esc(e.note)}</div>` : '<div class="add">＋ Add a note</div>'}</div>`;
        })
        .join('')
    : '<div class="empty">Finish a focus session to see it here.</div>';
  $('log')
    .querySelectorAll('.ent')
    .forEach(el => (el.onclick = () => openNote(el.dataset.id, false)));
  renderExams();
  renderSyncBar();
  const w = $('btnWipe');
  w.textContent = 'Reset all stats';
  w.dataset.armed = '';
}
$('btnWipe').onclick = () => {
  const w = $('btnWipe');
  if (!w.dataset.armed) {
    w.dataset.armed = '1';
    w.textContent = 'Tap again to delete all stats';
    setTimeout(() => {
      w.dataset.armed = '';
      w.textContent = 'Reset all stats';
    }, 4000);
    return;
  }
  const now2 = Date.now();
  LOG.forEach(e => (DEL[e.id] = now2));
  LOG = [];
  saveLog();
  renderStats();
  toast('Stats cleared');
};
