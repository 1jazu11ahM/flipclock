'use strict';
/* notes.js — Session notes: the 'What did you cover?' box after a focus session. */

/* ---------- session notes ---------- */
let noteId = null;
function openNote(id, fresh) {
  const e = LOG.find(x => x.id === id);
  if (!e) return;
  if (fresh && document.body.dataset.sheet) return; // don't interrupt another panel
  noteId = id;
  const t = new Date(e.t);
  $('noteSub').textContent =
    `${fmt(e.s)}${e.subj ? ' of ' + e.subj : ''} · ${t.getHours() % 12 || 12}:${two(t.getMinutes())} ${t.getHours() < 12 ? 'am' : 'pm'}`;
  $('noteText').value = e.note || '';
  $('noteDel').classList.toggle('hidden', fresh);
  $('noteSkip').textContent = fresh ? 'Skip' : 'Cancel';
  openSheet('note');
  setTimeout(() => $('noteText').focus(), 80);
}
const closeNote = () => {
  $('noteText').blur();
  const back = noteId && !$('noteDel').classList.contains('hidden');
  noteId = null;
  if (back) {
    renderStats();
    openSheet('stats');
  } else openSheet(false);
};
$('noteSave').onclick = () => {
  const e = LOG.find(x => x.id === noteId);
  if (e) {
    e.note = $('noteText').value.trim();
    e.m = Date.now();
    saveLog();
  }
  closeNote();
};
$('noteSkip').onclick = closeNote;
$('noteDel').onclick = () => {
  const b = $('noteDel');
  if (!b.dataset.armed) {
    b.dataset.armed = '1';
    b.textContent = 'Tap again to delete';
    setTimeout(() => {
      b.dataset.armed = '';
      b.textContent = 'Delete session';
    }, 3500);
    return;
  }
  b.dataset.armed = '';
  b.textContent = 'Delete session';
  DEL[noteId] = Date.now();
  LOG = LOG.filter(x => x.id !== noteId);
  saveLog();
  closeNote();
  toast('Session deleted');
};
$('noteText').addEventListener('keydown', e => e.stopPropagation());
