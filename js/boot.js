'use strict';
/* boot.js — Startup: keyboard shortcuts, iPad gesture fixes, offline support, then the first draw and the 1-second tick. Loaded last. */

// keyboard (Magic Keyboard / Smart Keyboard)
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === ' ') {
    e.preventDefault();
    if (S.mode !== 'pomo') setMode('pomo');
    P.running ? pause() : start();
  } else if (k === 'r') {
    reset();
  } else if (k === 's') {
    nextPhase(false);
    render();
    poke();
  } else if (k === 'c') {
    setMode('clock');
  } else if (k === 'p') {
    setMode('pomo');
  } else if (k === 'escape') {
    openSheet(false);
  } else if (k === 't') {
    renderStats();
    openSheet('stats');
  }
});

// block pinch / double-tap zoom on iPadOS
document.addEventListener('gesturestart', e => e.preventDefault());
let lastTouch = 0;
document.addEventListener(
  'touchend',
  e => {
    const n = Date.now();
    if (n - lastTouch < 320 && !e.target.closest('button,input,textarea')) e.preventDefault();
    lastTouch = n;
  },
  { passive: false }
);

// offline support
if ('serviceWorker' in navigator && location.protocol === 'https:')
  navigator.serviceWorker.register('sw.js').catch(() => {});

freshCycle(true);
renderMySubj();
syncSettingsUI();
render(false);
poke();
// align ticks to the start of each second for crisp flips
(function tick() {
  loop();
  resyncEndSound();
  setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
})();
setInterval(() => {
  if (P.running) {
    const r = remaining();
    if (r <= 0) loop();
  }
}, 100);
document.addEventListener('visibilitychange', () => !document.hidden && resyncEndSound());
