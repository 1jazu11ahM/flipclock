'use strict';
/* wake.js — Keep the screen awake (Wake Lock API). */

/* ---------- wake lock ---------- */
let wake = null,
  wantAwake = false;
async function setAwake(on, quiet = false) {
  wantAwake = on;
  $('btnAwake').style.color = on ? 'var(--accent)' : '';
  try {
    if (on && 'wakeLock' in navigator) {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener?.('release', () => {
        wake = null;
      });
    } else if (!on && wake) {
      await wake.release();
      wake = null;
    } else if (on && !quiet) toast('Keep-awake not supported here — set Auto-Lock to Never');
  } catch (e) {
    if (on && !quiet) toast('Tap ☀︎ to keep the screen awake');
    wantAwake = false;
    $('btnAwake').style.color = '';
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && wantAwake && !wake) setAwake(true, true);
  if (!document.hidden) render(false);
});
