'use strict';
/* settings.js — Settings panel: steppers, toggles, themes, sound picker and volume. */

function syncSettingsUI() {
  document.querySelectorAll('.step').forEach(st => {
    const k = st.dataset.k;
    st.querySelector('output').textContent =
      k === 'goal' || k === 'cycleReset' ? fmt(S[k] * 60) : S[k] + (st.dataset.unit === '' ? '' : ' min');
  });
  document.querySelectorAll('.tog').forEach(t => t.classList.toggle('on', !!S[t.dataset.k]));
  document
    .querySelectorAll('#sounds button')
    .forEach(b => b.classList.toggle('on', b.dataset.s === (S.soundType || 'chime')));
  $('vol').value = S.volume ?? 80;
  $('sounds').style.opacity = $('vol').style.opacity = S.sound ? 1 : 0.4;
  document.querySelectorAll('#themes button').forEach(b => b.classList.toggle('on', b.dataset.t === S.theme));
  document.body.dataset.theme = S.theme;
  document.querySelector('meta[name=theme-color]').content =
    S.theme === 'paper' ? '#ece8df' : S.theme === 'night' ? '#05060a' : '#0b0b0e';
}
document.querySelectorAll('.step').forEach(st => {
  const [minus, , plus] = st.children;
  const k = st.dataset.k,
    lo = +st.dataset.min,
    hi = +st.dataset.max;
  const bump = d => {
    S[k] = Math.min(hi, Math.max(lo, S[k] + d * (+st.dataset.inc || 1)));
    save();
    syncSettingsUI();
    if (k === 'goal') {
      markMeta();
      renderStats();
      return;
    }
    if (POMO_KEYS.includes(k)) markMeta();
    if (!P.running && k === P.phase) {
      if (k === 'focus') logFocus();
      P.remain = dur(P.phase);
      P.sessDur = dur(P.phase);
    }
    savePomo();
    render(false);
  };
  // press-and-hold to repeat
  [
    [minus, -1],
    [plus, 1],
  ].forEach(([btn, d]) => {
    let rep = null,
      del = null;
    const stop = () => {
      clearTimeout(del);
      clearInterval(rep);
    };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      bump(d);
      del = setTimeout(() => (rep = setInterval(() => bump(d), 90)), 400);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  });
});
document.querySelectorAll('.tog').forEach(
  t =>
    (t.onclick = () => {
      S[t.dataset.k] = !S[t.dataset.k];
      save();
      if (POMO_KEYS.includes(t.dataset.k)) markMeta();
      if (t.dataset.k === 'sound') {
        unlockAudio();
        S.sound ? scheduleEndSound() : cancelEndSound();
      }
      if (t.dataset.k === 'startSound' && S.startSound) {
        unlockAudio();
        playStartSound('focus');
      }
      syncSettingsUI();
      layoutKey = '';
      render(false);
    })
);
Object.entries(THEMES).forEach(([name, col]) => {
  const b = document.createElement('button');
  b.dataset.t = name;
  b.title = name;
  b.style.background = 'rgba(255,255,255,.08)';
  b.innerHTML = `<span style="background:${name === 'night' ? 'linear-gradient(135deg,#ffcc1a 50%,#05060a 50%)' : name === 'paper' ? 'linear-gradient(135deg,#ece8df 50%,#d9622b 50%)' : `linear-gradient(135deg,${col} 50%,#1c1c22 50%)`}"></span>`;
  b.onclick = () => {
    S.theme = name;
    save();
    syncSettingsUI();
  };
  $('themes').appendChild(b);
});

Object.entries(SOUNDS).forEach(([k, label]) => {
  const b = document.createElement('button');
  b.dataset.s = k;
  b.innerHTML = `${label}<i>▶</i>`;
  b.onclick = () => {
    unlockAudio();
    S.soundType = k;
    S.sound = true;
    save();
    markMeta();
    syncSettingsUI();
    playSound(k, 'focus');
    if (P.running) scheduleEndSound();
  };
  $('sounds').appendChild(b);
});
$('vol').addEventListener('input', e => {
  S.volume = +e.target.value;
  save();
});
$('vol').addEventListener('change', () => {
  unlockAudio();
  markMeta();
  playSound(S.soundType || 'chime', 'focus');
  if (P.running) scheduleEndSound();
});
