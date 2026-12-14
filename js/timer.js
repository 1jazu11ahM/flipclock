'use strict';
/* timer.js — Pomodoro timer: state (P), start/pause/reset, moving to the next phase, finishing a session. */

/* ---------- pomodoro state ---------- */
const P = { phase: 'focus', running: false, endAt: 0, remain: S.focus * 60000, done: 0 };
try {
  const saved = JSON.parse(localStorage.getItem('flip.pomo') || 'null');
  if (saved) Object.assign(P, saved);
} catch (e) {}
const savePomo = () => {
  try {
    localStorage.setItem('flip.pomo', JSON.stringify(P));
  } catch (e) {}
};
const dur = ph => (ph === 'focus' ? S.focus : ph === 'short' ? S.short : S.long) * 60000;
const remaining = () => (P.running ? Math.max(0, P.endAt - Date.now()) : P.remain);
if (!P.sessDur) P.sessDur = P.phase === 'focus' ? dur('focus') : 0;

function start() {
  unlockAudio();
  if (P.running) return;
  freshCycle(true);
  P.running = true;
  P.lastActive = Date.now();
  P.endAt = Date.now() + P.remain;
  if (!wantAwake) setAwake(true, true);
  playStartSound(P.phase === 'focus' ? 'focus' : 'break');
  savePomo();
  render();
  poke();
  setTimeout(scheduleEndSound, 60);
}
function pause() {
  if (!P.running) return;
  cancelEndSound();
  P.lastActive = Date.now();
  P.remain = remaining();
  P.running = false;
  savePomo();
  render();
  poke();
}
function reset() {
  cancelEndSound();
  P.lastActive = Date.now();
  if (P.phase === 'focus') logFocus();
  P.running = false;
  P.remain = dur(P.phase);
  savePomo();
  render();
  poke();
}
function nextPhase(finished, keepSound) {
  P.lastActive = Date.now();
  if (!keepSound) cancelEndSound();
  pendingNodes = [];
  scheduledEnd = 0;
  scheduledAt = 0;
  if (P.phase === 'focus') {
    logFocus();
    if (finished) P.done++;
    P.phase = P.done > 0 && P.done % S.rounds === 0 ? 'long' : 'short';
  } else {
    if (P.phase === 'long') P.done = 0;
    P.phase = 'focus';
  }
  P.remain = dur(P.phase);
  P.sessDur = dur(P.phase);
  P.running = false;
  const auto = P.phase === 'focus' ? S.autoFocus : S.autoBreak;
  if (auto) {
    P.running = true;
    P.endAt = Date.now() + P.remain;
    setTimeout(scheduleEndSound, 60);
  }
  savePomo();
}
function complete() {
  const was = P.phase,
    pre = scheduledEnd === P.endAt && endSoundOnTime(); // the scheduled sound is playing right now
  nextPhase(true, pre);
  if (!pre) chime(was === 'focus' ? 'focus' : 'break'); // it slipped or never got scheduled: play it now
  toast(
    was === 'focus'
      ? P.phase === 'long'
        ? 'Great work — take a long break'
        : 'Focus done — take a break'
      : 'Break over — back to focus'
  );
  if (S.mode !== 'pomo') setMode('pomo');
  render();
  poke();
}

/* Fresh cycle: after a long gap (Settings → "Start a fresh cycle after", default 1h) the next session is
   Focus 1 of N again, so yesterday's sessions don't count toward today's long break.
   Also handles a timer whose end passed long ago while the app was closed: that session is logged quietly. */
function freshCycle(announce) {
  const gap = (S.cycleReset || 60) * 60000,
    now = Date.now();
  if (P.running) {
    if (now - P.endAt <= gap) return false;
    cancelEndSound();
    if (P.phase === 'focus') logFocus(P.endAt, true); // it ran to the end while the app was closed
  } else {
    const last = P.lastActive || (LOG.length ? LOG[LOG.length - 1].t : 0);
    if (!last || now - last <= gap) return false;
    if (P.phase === 'focus' && P.done === 0) return false; // already at the start of a cycle
    if (P.phase === 'focus') logFocus(0, true); // credit a paused, half-done focus session (if 1 min+)
  }
  P.phase = 'focus';
  P.done = 0;
  P.running = false;
  P.remain = dur('focus');
  P.sessDur = dur('focus');
  P.lastActive = now;
  savePomo();
  if (announce) toast('New study session — starting from Focus 1');
  return true;
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && freshCycle(true)) render(false);
});
