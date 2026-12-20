// Entry point: wires up every feature, connects to Firebase and switches screens on sign-in / sign-out.
//
// Folder map:
//   config.js            settings (admin email, owner email, task areas, default plan)
//   core/                utils, in-memory state, Firebase setup, database paths
//   ui/                  sheets (pop-up panels), icons
//   features/            one file per feature: tasks, timer, task-form, log-sheet, views,
//                        auth, help (user messages), admin (users + messages)
import { A, F, fb, initFirebase } from './core/firebase.js';
import { S, setRenderer, rerender, addSub, clearSubs, resetSession } from './core/state.js';
import { tasksCol, logsCol, userRef, listen } from './core/store.js';
import { $ } from './core/utils.js';
import { ADMIN } from './config.js';
import { initSheets, closeAllSheets } from './ui/sheets.js';
import { autoPlan } from './features/tasks.js';
import { initTimer } from './features/timer.js';
import { initTaskForm } from './features/task-form.js';
import { initLogSheet } from './features/log-sheet.js';
import { render, route, initViews } from './features/views.js';
import { initAuthUI, writeProfile } from './features/auth.js';
import { initHelp, startHelp } from './features/help.js';
import { initAdmin, startAdmin } from './features/admin.js';

/* ---------- 1. Wire up the screens (works before Firebase is ready) ---------- */
setRenderer(render);
initSheets();
initViews();
initTaskForm();
initLogSheet();
initTimer();
initAuthUI();
initHelp();
initAdmin();
route();

/* ---------- 2. Load a normal user's data ---------- */
function startTracker() {
  const msg = $('msg');
  msg.textContent = 'Loading your tasks…';
  const slow = setTimeout(() => { msg.textContent = "Can't reach your saved data yet. It will load when you're back online."; }, 10000);
  let pending = 2;
  const loaded = () => { if (--pending === 0) { clearTimeout(slow); msg.textContent = ''; } };
  const fail = e => { console.warn(e); clearTimeout(slow); msg.textContent = 'Something went wrong loading your data. Reopen the app to try again.'; };
  let gotTasks = false, gotLogs = false;

  addSub(listen(tasksCol(), s => {
    S.tasks = s.docs.map(d => ({ ...d.data(), id: d.id })).filter(t => t.kind === 'task');
    if (!s.metadata.fromCache) { S.tasksLoaded = true; if (!gotTasks) { gotTasks = true; loaded(); } }
    rerender(); autoPlan();
  }, fail));

  addSub(listen(F.query(logsCol(), F.orderBy('date', 'desc'), F.limit(400)), s => {
    S.logs = {};
    s.docs.forEach(d => { const v = d.data(); if (v) S.logs[d.id] = { date: v.date, m: { ...(v.m || {}) }, d: { ...(v.d || {}) } }; });
    if (!s.metadata.fromCache && !gotLogs) { gotLogs = true; loaded(); }
    rerender();
  }, fail));

  addSub(listen(userRef(), s => {
    S.meta = { ...(s.data() || {}) };
    if (!s.metadata.fromCache) S.metaLoaded = true;
    rerender(); autoPlan();
  }, e => console.warn(e)));
}

/* ---------- 3. Connect to Firebase and react to sign-in / sign-out ---------- */
(async () => {
  if (!(await initFirebase())) {
    $('msg').textContent = 'Firebase is not connected yet. Deploy with "firebase deploy" (see README).';
    return;
  }
  A.onAuthStateChanged(fb.auth, u => {
    clearSubs();
    closeAllSheets();
    resetSession();
    document.body.classList.remove('admin', 'out');
    $('toast').classList.remove('on');

    if (!u) { document.body.classList.add('out'); route(); return; }

    S.user = u;
    S.email = (u.email || '').toLowerCase();
    if (S.email === ADMIN) { document.body.classList.add('admin'); startAdmin(); return; }

    S.uid = u.uid;
    writeProfile(u);
    $('who').textContent = u.displayName || u.email || 'you';
    startTracker();
    startHelp();
    route();
  });
})();

/* ---------- 4. Offline support ---------- */
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
