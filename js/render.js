'use strict';
/* render.js — Drawing the screen: render() for Clock and Pomodoro, and loop() run every second. */

/* ---------- render ---------- */
function render(animate = true) {
  const app = $('app');
  if (S.mode === 'clock') {
    const d = new Date();
    let h = d.getHours();
    const ap = h >= 12 ? 'PM' : 'AM';
    if (!S.h24) {
      h = h % 12 || 12;
    }
    buildLayout('2|2' + (S.secs ? '|2s' : '') + (S.h24 ? '' : '|ap'));
    const vals = [two(h), two(d.getMinutes())];
    if (S.secs) vals.push(two(d.getSeconds()));
    setGroups(vals, animate);
    if (ampmEl) ampmEl.textContent = ap;
    $('labelText').textContent = DAYS[d.getDay()];
    $('date').textContent = `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    $('label').classList.remove('brk');
    $('pip').classList.add('pulse');
    document.querySelectorAll('.colon').forEach(c => c.classList.toggle('blink', !S.secs));
  } else {
    const ms = remaining();
    const total = Math.ceil(ms / 1000);
    const m = Math.floor(total / 60),
      s = total % 60;
    buildLayout('2|2');
    setGroups([two(Math.min(m, 99)), two(s)], animate);
    const brk = P.phase !== 'focus';
    const cyc = (P.done % S.rounds) + (P.phase === 'focus' ? 1 : 0);
    $('labelText').textContent =
      P.phase === 'focus'
        ? `Focus · ${Math.min(cyc || S.rounds, S.rounds)} of ${S.rounds}`
        : P.phase === 'short'
          ? 'Short break'
          : 'Long break';
    $('label').classList.toggle('brk', brk);
    $('pip').classList.toggle('pulse', P.running);
    $('bar').classList.toggle('brk', brk);
    $('barFill').style.width = (100 * (1 - ms / dur(P.phase))).toFixed(2) + '%';
    $('btnPlay').classList.toggle('brk', brk);
    $('icPlay').classList.toggle('hidden', P.running);
    $('icPause').classList.toggle('hidden', !P.running);
    // dots
    const dots = $('dots');
    if (dots.children.length !== S.rounds) {
      dots.innerHTML = '<i></i>'.repeat(S.rounds);
    }
    const doneInCycle = P.phase === 'long' ? S.rounds : P.done % S.rounds;
    [...dots.children].forEach((el, i) => {
      el.classList.toggle('done', i < doneInCycle);
      el.classList.toggle('cur', P.phase === 'focus' && i === doneInCycle);
    });
  }
  const pomo = S.mode === 'pomo';
  $('btnSubj').classList.toggle('hidden', !pomo);
  $('todayLine').classList.toggle('hidden', !pomo);
  if (pomo) {
    const dl = S.subject ? daysLeft(S.exams[S.subject]) : null;
    $('btnSubj').textContent = S.subject
      ? '📚 ' + S.subject + (dl === 0 ? ' · exam today!' : dl > 0 ? ` · exam in ${dl} day${dl > 1 ? 's' : ''}` : '')
      : '＋ What are you studying?';
    $('btnSubj').classList.toggle('set', !!S.subject);
    const td = secsOn(dayKey(Date.now()));
    $('todayLine').innerHTML = `Today <b>${fmt(td)}</b> · goal ${fmt(S.goal * 60)}`;
    if (document.body.dataset.sheet === 'stats' && P.running && P.phase === 'focus') renderStats();
  }
  $('date').classList.toggle('hidden', pomo);
  $('bar').classList.toggle('hidden', !pomo);
  $('dots').classList.toggle('hidden', !pomo);
  $('controls').style.visibility = pomo ? 'visible' : 'hidden';
  $('tabClock').classList.toggle('on', !pomo);
  $('tabPomo').classList.toggle('on', pomo);
}

function loop() {
  if (P.running && Date.now() >= P.endAt) {
    complete();
  }
  render();
}
