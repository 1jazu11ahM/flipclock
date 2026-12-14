'use strict';
/* core.js — Shared basics: $, settings (S) and saving, date/format helpers, toast. */

const $ = id => document.getElementById(id);
const DEF = {
  focus: 25,
  short: 5,
  long: 15,
  rounds: 4,
  autoBreak: true,
  autoFocus: false,
  sound: true,
  startSound: true,
  h24: false,
  secs: true,
  autoHide: true,
  theme: 'amber',
  mode: 'clock',
  goal: 120,
  soundType: 'chime',
  volume: 80,
  cycleReset: 60,
  subject: '',
  subjects: [],
  exams: {},
  askNotes: true,
  metaM: 0,
};
const THEMES = {
  night: '#ffcc1a',
  amber: '#ff8a3d',
  ice: '#6cc4ff',
  mint: '#4fd1a5',
  crimson: '#ff4d5e',
  mono: '#e8e4da',
  paper: '#ece8df',
};
let S = { ...DEF };
try {
  Object.assign(S, JSON.parse(localStorage.getItem('flip.settings') || '{}'));
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem('flip.settings', JSON.stringify(S));
  } catch (e) {}
};

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const two = n => String(n).padStart(2, '0');
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const dayKey = t => {
  const d = new Date(t);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};
const fmt = sec => {
  const m = Math.round(sec / 60);
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60),
    r = m % 60;
  return h + 'h' + (r ? ' ' + r + 'm' : '');
};

// toast
let toastT = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 3200);
}
