// Task timer. The running timer is saved in users/{uid}.timer so it survives closing the app
// and shows on every device.
import { F } from '../core/firebase.js';
import { S, rerender } from '../core/state.js';
import { write, userRef } from '../core/store.js';
import { $, key, fm, toast } from '../core/utils.js';
import { addMins } from './tasks.js';

let tick = null;

/** Start the timer on a task. Tapping the same task again stops it; another task switches over. */
export function startTimer(id) {
  const run = S.meta.timer;
  if (run && run.tid === id) { stopTimer(); return; }
  if (run) stopTimer(true);
  S.meta = { ...S.meta, timer: { tid: id, start: Date.now() } };
  write('meta', () => F.setDoc(userRef(), { timer: S.meta.timer }, { merge: true }));
  rerender();
}

/** Stop the timer and log the time (if at least 30 seconds) to the day it started. */
export function stopTimer(silent) {
  const run = S.meta.timer;
  if (!run) return;
  const mins = (Date.now() - run.start) / 60000;
  S.meta = { ...S.meta, timer: null };
  write('meta', () => F.setDoc(userRef(), { timer: null }, { merge: true }));
  const t = S.tasks.find(x => x.id === run.tid);
  if (t && mins >= 0.5) {
    addMins(run.tid, mins, key(new Date(run.start)));
    if (!silent) toast('Logged ' + fm(mins) + ' to ' + t.title);
  } else {
    rerender();
    if (!silent) toast('Under a minute, not logged');
  }
}

/** Draws the orange timer bar and keeps its clock ticking. */
export function drawTimer() {
  const run = S.meta.timer, el = $('timer');
  const t = run && S.tasks.find(x => x.id === run.tid);
  el.classList.toggle('on', !!t);
  clearInterval(tick);
  if (!t) return;
  $('t-name').textContent = t.title;
  const up = () => {
    const s = Math.max(0, Math.floor((Date.now() - run.start) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    $('t-clock').textContent = (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
  };
  up();
  tick = setInterval(up, 1000);
}

export function initTimer() {
  $('t-stop').addEventListener('click', () => stopTimer());
}
