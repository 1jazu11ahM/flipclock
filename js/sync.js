'use strict';
/* sync.js — Cloud sync with Supabase (same project/account as QuizCraft). Table: flipclock (see supabase/setup.sql). */

/* ---------- cloud sync (Supabase, same project/account as QuizCraft) ---------- */
const SB_URL = 'https://qwhdrdbryslzpjoewvli.supabase.co',
  SB_KEY = 'sb_publishable_ke35DS0n31oBosXc7rV9Kg_3jHg2C72';
const APP_URL = location.origin + location.pathname;
let sb = null,
  user = null,
  syncState = 'off',
  lastSync = 0,
  inSync = false,
  syncAgain = false,
  syncT = null;
function scheduleSync(ms = 1500) {
  if (!user) return;
  clearTimeout(syncT);
  syncT = setTimeout(sync, ms);
}
const POMO_KEYS = [
  'focus',
  'short',
  'long',
  'rounds',
  'autoBreak',
  'autoFocus',
  'sound',
  'startSound',
  'soundType',
  'volume',
  'askNotes',
  'cycleReset',
];
function localData() {
  const pomo = {};
  POMO_KEYS.forEach(k => (pomo[k] = S[k]));
  return { log: LOG, del: DEL, meta: { subjects: S.subjects, exams: S.exams, goal: S.goal, pomo, m: S.metaM || 0 } };
}
function merge(a, b) {
  const del = { ...(a.del || {}) };
  Object.entries(b.del || {}).forEach(([k, v]) => {
    del[k] = Math.max(del[k] || 0, v);
  });
  const by = {};
  [...(a.log || []), ...(b.log || [])].forEach(e => {
    if (!e || !e.id) return;
    const o = by[e.id];
    if (!o || (e.m || 0) > (o.m || 0)) by[e.id] = e;
  });
  const log = Object.values(by)
    .filter(e => !(del[e.id] && del[e.id] >= (e.m || 0)))
    .sort((x, y) => x.t - y.t);
  const meta = ((b.meta || {}).m || 0) > ((a.meta || {}).m || 0) ? b.meta : a.meta;
  return { log, del, meta };
}
async function sync() {
  if (!sb || !user) return;
  if (inSync) {
    syncAgain = true;
    return;
  }
  if (!navigator.onLine) {
    syncState = 'offline';
    renderSyncBar();
    return;
  }
  inSync = true;
  syncState = 'busy';
  renderSyncBar();
  try {
    const { data: row, error } = await sb.from('flipclock').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    const remote = row?.data || { log: [], del: {}, meta: { m: 0 } };
    const merged = merge(localData(), remote);
    LOG = merged.log;
    DEL = merged.del;
    if (merged.meta && (merged.meta.m || 0) >= (S.metaM || 0) && merged.meta !== localData().meta) {
      S.subjects = merged.meta.subjects || [];
      S.exams = merged.meta.exams || {};
      if (merged.meta.goal) S.goal = merged.meta.goal;
      S.metaM = merged.meta.m || 0;
      if (merged.meta.pomo) {
        const before = dur(P.phase),
          idle = !P.running && P.remain === before;
        POMO_KEYS.forEach(k => {
          if (merged.meta.pomo[k] !== undefined) S[k] = merged.meta.pomo[k];
        });
        if (idle && dur(P.phase) !== before) {
          P.remain = dur(P.phase);
          P.sessDur = dur(P.phase);
          savePomo();
        }
      }
    }
    try {
      localStorage.setItem('flip.log', JSON.stringify(LOG));
      localStorage.setItem('flip.del', JSON.stringify(DEL));
    } catch (e) {}
    save();
    if (JSON.stringify(merged) !== JSON.stringify(remote)) {
      const { error: e2 } = await sb
        .from('flipclock')
        .upsert({ user_id: user.id, data: merged, updated_at: new Date().toISOString() });
      if (e2) throw e2;
    }
    lastSync = Date.now();
    syncState = 'ok';
    renderMySubj();
    syncSettingsUI();
    render(false);
    if (document.body.dataset.sheet === 'stats') renderStats();
  } catch (e) {
    console.warn('sync failed', e);
    syncState = /relation|does not exist|schema cache/i.test(e.message || '')
      ? 'notable'
      : navigator.onLine
        ? 'error'
        : 'offline';
  } finally {
    inSync = false;
    renderSyncBar();
    if (syncAgain) {
      syncAgain = false;
      scheduleSync(400);
    }
  }
}
function renderSyncBar() {
  const bar = $('syncBar');
  if (!bar) return;
  const st = bar.querySelector('.st'),
    btn = $('btnSync');
  if (!sb) {
    st.innerHTML = '<b>Cloud sync unavailable</b>Check your internet connection';
    btn.classList.add('hidden');
    return;
  }
  btn.classList.remove('hidden');
  if (!user) {
    st.innerHTML = '<b>Cloud sync is off</b>Sign in to back up your stats and sync devices';
    btn.textContent = 'Sign in';
    btn.className = 'pri';
    return;
  }
  const msg =
    {
      ok:
        '✓ Synced' +
        (lastSync ? ' at ' + new Date(lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''),
      busy: '⟳ Syncing…',
      offline: 'Offline — will sync when you reconnect',
      error: '⚠ Sync failed — will retry',
      notable: '⚠ Database table missing — run the setup SQL',
    }[syncState] || '';
  st.innerHTML = `<b>${esc(user.email || 'Signed in')}</b>${msg}`;
  btn.textContent = 'Sign out';
  btn.className = '';
}
$('btnSync').onclick = async () => {
  if (!user) {
    $('aMsg').textContent = '';
    openSheet('auth');
    return;
  }
  await sync();
  await sb.auth.signOut();
  toast('Signed out — your stats stay on this device');
};
const aMsg = (t, bad) => {
  $('aMsg').textContent = t;
  $('aMsg').style.color = bad ? '#ff6b78' : '#4fd1a5';
};
const authBack = () => {
  ['aEmail', 'aPass'].forEach(i => $(i).blur());
  renderStats();
  openSheet('stats');
};
$('aCancel').onclick = authBack;
$('aGoogle').onclick = async () => {
  if (!sb) return aMsg('Sync isn’t available right now.', 1);
  if (navigator.standalone)
    aMsg('Tip: Google sign-in opens outside the Home Screen app — email sign-in works best here.');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: APP_URL } });
  if (error) aMsg(error.message, 1);
};
$('aSignIn').onclick = async () => {
  if (!sb) return aMsg('Sync isn’t available right now.', 1);
  const email = $('aEmail').value.trim(),
    password = $('aPass').value;
  if (!email || !password) return aMsg('Enter your email and password.', 1);
  aMsg('Signing in…');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return aMsg(error.message, 1);
  $('aPass').value = '';
  authBack();
  toast('Signed in — syncing your stats');
};
['aEmail', 'aPass'].forEach(i =>
  $(i).addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') $('aSignIn').click();
  })
);
function initSync() {
  if (sb || !window.supabase) return;
  sb = supabase.createClient(SB_URL, SB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'flipclock-auth' },
  });
  sb.auth.onAuthStateChange((ev, session) => {
    const was = user?.id;
    user = session?.user || null;
    if (user && user.id !== was) setTimeout(sync, 0);
    if (!user) syncState = 'off';
    renderSyncBar();
  });
  sb.auth.getSession().then(() => {
    if (/access_token=|refresh_token=/.test(location.hash)) history.replaceState(null, '', location.pathname);
  });
  renderSyncBar();
}
window.initSync = initSync;
setInterval(() => {
  if (user && !document.hidden) sync();
}, 120000);
document.addEventListener('visibilitychange', () => {
  if (user) document.hidden ? sync() : scheduleSync(300);
});
addEventListener('online', () => {
  if (user) sync();
});
