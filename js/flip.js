'use strict';
/* flip.js — Flip cards: building the card layout, flip animation, and sizing cards to the screen. */

/* ---------- flip cards ---------- */
function makeCard() {
  const c = document.createElement('div');
  c.className = 'card';
  c.innerHTML =
    '<div class="half h-top"><span></span></div><div class="half h-bot"><span></span></div><div class="half f-top"><span></span></div><div class="half f-bot"><span></span></div>';
  const [t, b, ft, fb] = c.querySelectorAll('span');
  c._p = { t, b, ft, fb };
  c._v = null;
  c.querySelector('.f-bot').addEventListener('animationend', e => {
    if (e.animationName !== 'fbot') return;
    c._p.b.textContent = c._v;
    c.classList.remove('flip');
  });
  return c;
}
function setCard(c, v, animate = true) {
  if (c._v === v) return;
  const old = c._v;
  c._v = v;
  const p = c._p;
  if (old === null || !animate || document.hidden) {
    p.t.textContent = p.b.textContent = p.ft.textContent = p.fb.textContent = v;
    c.classList.remove('flip');
    return;
  }
  p.t.textContent = v;
  p.fb.textContent = v;
  p.ft.textContent = old;
  p.b.textContent = old;
  c.classList.remove('flip');
  void c.offsetWidth;
  c.classList.add('flip');
}

let layoutKey = '',
  groups = [],
  ampmEl = null;
function buildLayout(key) {
  if (key === layoutKey) return;
  layoutKey = key;
  const clock = $('clock');
  clock.innerHTML = '';
  groups = [];
  ampmEl = null;
  const parts = key.split('|'); // e.g. "2|2|2s|ap"
  parts.forEach((p, i) => {
    if (p === 'ap') {
      ampmEl = document.createElement('div');
      ampmEl.className = 'ampm';
      clock.appendChild(ampmEl);
      return;
    }
    if (i > 0 && parts[i - 1] !== 'ap') {
      const col = document.createElement('div');
      col.className = 'colon' + (p.endsWith('s') ? ' small-col' : '');
      col.innerHTML = '<i></i><i></i>';
      clock.appendChild(col);
    }
    const g = document.createElement('div');
    g.className = 'group' + (p.endsWith('s') ? ' small' : '');
    const n = parseInt(p, 10);
    const cards = [];
    for (let k = 0; k < n; k++) {
      const c = makeCard();
      g.appendChild(c);
      cards.push(c);
    }
    clock.appendChild(g);
    groups.push(cards);
  });
  size();
}
function setGroups(strs, animate = true) {
  strs.forEach((s, i) => {
    const g = groups[i];
    if (!g) return;
    s.padStart(g.length, '0')
      .split('')
      .forEach((ch, k) => setCard(g[k], ch, animate));
  });
}

/* responsive sizing: fit cards to the screen in both orientations */
function size() {
  const W = innerWidth,
    H = innerHeight;
  const big = groups
    .filter((g, i) => !(layoutKey.split('|').filter(p => p !== 'ap')[i] || '').endsWith('s'))
    .reduce((a, g) => a + g.length, 0);
  const small = groups.reduce((a, g) => a + g.length, 0) - big;
  const nGroups = groups.length;
  const ratio = 0.7,
    sRatio = 0.55; // width/height, small cards scale
  // widths in units of big-card height: big*ratio*h + small*ratio*sRatio*h + gaps
  const gapU = 0.06,
    colonU = 0.075 + 4.4 * gapU;
  const units =
    big * ratio +
    small * ratio * sRatio +
    (big + small - nGroups) * gapU +
    (nGroups - 1) * colonU +
    (ampmEl ? 0.32 + 2.2 * gapU : 0);
  const availW = (W - 80) * 0.9,
    availH = H * (W > H ? 0.4 : 0.28);
  let ch = Math.min(availW / units, availH);
  ch = Math.max(60, Math.floor(ch));
  const r = document.documentElement.style;
  r.setProperty('--ch', ch + 'px');
  r.setProperty('--cw', Math.round(ch * ratio) + 'px');
  r.setProperty('--chS', Math.round(ch * sRatio) + 'px');
  r.setProperty('--cwS', Math.round(ch * ratio * sRatio) + 'px');
  r.setProperty('--gap', Math.round(ch * gapU) + 'px');
  r.setProperty('--r', Math.round(ch * 0.085) + 'px');
}
addEventListener('resize', size);
addEventListener('orientationchange', () => setTimeout(size, 200));
