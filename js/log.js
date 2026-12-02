'use strict';
/* log.js — Study log: logged focus sessions (LOG), deletions (DEL), logFocus(), daily totals. */

/* ---------- study log ---------- */
let LOG = [];
try {
  LOG = JSON.parse(localStorage.getItem('flip.log') || '[]');
} catch (e) {}
let DEL = {};
try {
  DEL = JSON.parse(localStorage.getItem('flip.del') || '{}');
} catch (e) {}
LOG.forEach(e => {
  if (!e.id) e.id = 'e' + e.t;
  if (!e.m) e.m = e.t;
});
const saveLog = () => {
  try {
    localStorage.setItem('flip.log', JSON.stringify(LOG));
    localStorage.setItem('flip.del', JSON.stringify(DEL));
  } catch (e) {}
  if (typeof scheduleSync === 'function') scheduleSync();
};
const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function markMeta() {
  S.metaM = Date.now();
  save();
  if (typeof scheduleSync === 'function') scheduleSync();
}
const focusElapsed = () => (P.phase === 'focus' ? Math.max(0, Math.min(P.sessDur, P.sessDur - remaining())) : 0);
function logFocus(at, quiet) {
  const ms = focusElapsed();
  if (ms >= 60000) {
    const e = {
      id: newId(),
      t: at || Date.now(),
      s: Math.round(ms / 1000),
      subj: S.subject || '',
      note: '',
      m: Date.now(),
    };
    LOG.push(e);
    saveLog();
    if (S.askNotes && !quiet) setTimeout(() => openNote(e.id, true), 400);
  }
  P.sessDur = dur('focus');
}
function secsOn(key) {
  let t = LOG.reduce((a, e) => a + (dayKey(e.t) === key ? e.s : 0), 0);
  if (key === dayKey(Date.now())) t += Math.floor(focusElapsed() / 1000);
  return t;
}
