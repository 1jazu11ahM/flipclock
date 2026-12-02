'use strict';
/* sound.js — Sounds: unlocking audio, the 7 synthesized end sounds, and pre-scheduling the end sound on the audio clock. */

/* ---------- audio (unlocked on first tap for iOS) ---------- */
let actx = null;
function unlockAudio() {
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (actx && actx.state === 'suspended') actx.resume();
}
/* ---------- sounds (synthesized, no files needed) ---------- */
const SOUNDS = {
  chime: 'Chime',
  bell: 'Bell',
  marimba: 'Marimba',
  digital: 'Digital alarm',
  gong: 'Gong',
  zen: 'Zen bowl',
  levelup: 'Level up',
};
function tone(out, t, f, dur, { type = 'sine', vol = 0.35, attack = 0.01, partials = null } = {}) {
  const nodes = [];
  (partials || [[1, 1]]).forEach(([mult, amp]) => {
    const o = actx.createOscillator(),
      g = actx.createGain();
    o.type = type;
    o.frequency.value = f * mult;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
    nodes.push(o);
  });
  return nodes;
}
function playSound(name, kind, at) {
  if (!actx) return [];
  const t0 = Math.max(at ?? actx.currentTime, actx.currentTime) + 0.03,
    up = kind !== 'break';
  const out = actx.createGain();
  out.gain.value = Math.pow((S.volume ?? 80) / 100, 1.6);
  out.connect(actx.destination);
  let n = [];
  const seq = (notes, step, fn) => notes.forEach((f, i) => (n = n.concat(fn(t0 + i * step, f, i))));
  switch (name) {
    case 'bell':
      for (let r = 0; r < 3; r++)
        n = n.concat(
          tone(out, t0 + r * 1.4, up ? 880 : 659.25, 2.6, {
            vol: 0.3,
            attack: 0.004,
            partials: [
              [1, 1],
              [2.01, 0.5],
              [3.02, 0.28],
              [4.17, 0.16],
              [5.43, 0.08],
            ],
          })
        );
      break;
    case 'marimba': {
      const m = up
        ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5]
        : [1046.5, 783.99, 659.25, 523.25, 659.25, 523.25];
      for (let r = 0; r < 2; r++)
        m.forEach(
          (f, i) =>
            (n = n.concat(
              tone(out, t0 + r * 1.5 + i * 0.16, f, 0.55, {
                vol: 0.4,
                attack: 0.003,
                partials: [
                  [1, 1],
                  [4, 0.12],
                  [9.2, 0.04],
                ],
              })
            ))
        );
      break;
    }
    case 'digital':
      for (let g = 0; g < 3; g++)
        for (let k = 0; k < 4; k++)
          n = n.concat(
            tone(out, t0 + g * 1 + k * 0.13, up ? 1760 : 1320, 0.09, { type: 'square', vol: 0.12, attack: 0.002 })
          );
      break;
    case 'gong':
      n = n.concat(
        tone(out, t0, up ? 98 : 82.4, 6, {
          vol: 0.5,
          attack: 0.02,
          partials: [
            [1, 1],
            [1.48, 0.6],
            [2.01, 0.45],
            [2.76, 0.3],
            [3.4, 0.2],
            [4.7, 0.1],
          ],
        })
      );
      break;
    case 'zen':
      for (let r = 0; r < 2; r++)
        n = n.concat(
          tone(out, t0 + r * 3, up ? 528 : 432, 4.5, {
            vol: 0.32,
            attack: 0.08,
            partials: [
              [1, 1],
              [2.71, 0.25],
              [5.1, 0.08],
            ],
          })
        );
      break;
    case 'levelup':
      seq(
        up ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] : [1568, 1318.5, 1046.5, 783.99, 659.25, 523.25],
        0.075,
        (t, f) => tone(out, t, f, 0.18, { type: 'square', vol: 0.09, attack: 0.003 })
      );
      n = n.concat(tone(out, t0 + 0.5, up ? 2093 : 523.25, 0.7, { type: 'triangle', vol: 0.25, attack: 0.005 }));
      break;
    default: {
      // chime
      const notes = up ? [659.25, 783.99, 1046.5] : [1046.5, 783.99, 659.25];
      for (let r = 0; r < 2; r++)
        notes.forEach(
          (f, i) => (n = n.concat(tone(out, t0 + r * 1.1 + i * 0.22, f, 1.2, { vol: 0.35, attack: 0.02 })))
        );
    }
  }
  return n;
}
function chime(kind) {
  if (S.sound && actx) playSound(S.soundType || 'chime', kind);
}

/* pre-schedule the end sound on the audio clock, so it plays on time even when the window is in the background */
let pendingNodes = [],
  scheduledEnd = 0;
function cancelEndSound() {
  pendingNodes.forEach(o => {
    try {
      o.stop();
    } catch (e) {}
  });
  pendingNodes = [];
  scheduledEnd = 0;
}
function scheduleEndSound() {
  cancelEndSound();
  if (!S.sound || !actx || !P.running || actx.state !== 'running') return;
  const delay = (P.endAt - Date.now()) / 1000;
  if (delay < 0.2) return;
  pendingNodes = playSound(S.soundType || 'chime', P.phase === 'focus' ? 'focus' : 'break', actx.currentTime + delay);
  scheduledEnd = P.endAt;
}
