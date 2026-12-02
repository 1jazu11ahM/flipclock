'use strict';
/* ui.js — Mode switching (tabs + swipe), main buttons, auto-hide (poke), opening panels. */

/* ---------- mode + ui ---------- */
function setMode(m, dir = 0) {
  if (m === S.mode) return;
  S.mode = m;
  save();
  layoutKey = '';
  render(false);
  poke();
  const st = document.querySelector('.stage');
  if (dir && st.animate)
    st.animate(
      [
        { transform: `translateX(${dir * 60}px)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
}

/* swipe between Clock and Pomodoro */
(() => {
  let x0 = null,
    y0 = 0,
    t0 = 0;
  addEventListener(
    'pointerdown',
    e => {
      if (document.body.dataset.sheet || (e.pointerType === 'mouse' && e.button !== 0)) {
        x0 = null;
        return;
      }
      if (e.clientX < 24 || e.clientX > innerWidth - 24) {
        x0 = null;
        return;
      } // leave Safari's edge back-swipe alone
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = Date.now();
    },
    { passive: true }
  );
  addEventListener(
    'pointerup',
    e => {
      if (x0 === null) return;
      const dx = e.clientX - x0,
        dy = e.clientY - y0,
        dt = Date.now() - t0;
      x0 = null;
      if (dt > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0 && S.mode === 'clock') {
        unlockAudio();
        setMode('pomo', 1);
      } else if (dx > 0 && S.mode === 'pomo') setMode('clock', -1);
    },
    { passive: true }
  );
  addEventListener(
    'pointercancel',
    () => {
      x0 = null;
    },
    { passive: true }
  );
})();
$('tabClock').onclick = () => setMode('clock', -1);
$('tabPomo').onclick = () => {
  unlockAudio();
  setMode('pomo', 1);
};
$('btnPlay').onclick = () => (P.running ? pause() : start());
$('btnReset').onclick = () => {
  unlockAudio();
  reset();
};
$('btnSkip').onclick = () => {
  unlockAudio();
  nextPhase(false);
  render();
  poke();
};
$('btnAwake').onclick = () => setAwake(!wantAwake);

// auto-hide chrome after inactivity
let idleT = null;
function poke() {
  $('app').classList.remove('idle');
  clearTimeout(idleT);
  if (S.autoHide && !document.body.dataset.sheet && !(S.mode === 'pomo' && !P.running))
    idleT = setTimeout(() => $('app').classList.add('idle'), 5000);
}
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, poke, { passive: true }));
// mouse/trackpad: any real movement shows the controls again (desktop / installed Chrome app)
let lastMove = 0,
  mx = -1,
  my = -1;
addEventListener(
  'pointermove',
  e => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) < 4) return; // ignore jitter
    mx = e.clientX;
    my = e.clientY;
    const n = Date.now();
    if (n - lastMove < 250) return;
    lastMove = n;
    poke();
  },
  { passive: true }
);
addEventListener('wheel', poke, { passive: true });

// settings
const openSheet = o => {
  if (o) document.body.dataset.sheet = o === true ? 'settings' : o;
  else delete document.body.dataset.sheet;
  poke();
};
$('btnSettings').onclick = () => openSheet(true);
$('btnClose').onclick =
  $('scrim').onclick =
  $('btnCloseStats').onclick =
    () => {
      $('subjInput').blur();
      openSheet(false);
    };
$('btnStats').onclick = () => {
  renderStats();
  openSheet('stats');
};
