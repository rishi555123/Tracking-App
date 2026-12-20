// Task logic: which tasks happen on which day, logged minutes, done flags, stats, default plan.
import { F } from '../core/firebase.js';
import { S, rerender } from '../core/state.js';
import { write, taskRef, logRef, userRef } from '../core/store.js';
import { key, addDays, today, fm, shortDate, toast } from '../core/utils.js';
import { DN, ORDER, PLAN, OWNER } from '../config.js';

/** Target minutes for task t on date d (0 = not scheduled that day). */
export function minsOn(t, d) {
  const k = key(d);
  if (t.once) return t.date === k ? (t.mins || 0) : 0;
  if ((t.from && k < t.from) || (t.until && k > t.until)) return 0;
  return t.mins?.[d.getDay()] || 0;
}

export const logged = (k, id) => S.logs[k]?.m?.[id] || 0;
export const isDone = (k, t) => t.once ? !!t.done : !!S.logs[k]?.d?.[t.id];

/** Set minutes and/or done for one task on one day. Updates the screen at once, saves in the background. */
export function setLog(k, id, mins, done) {
  const cur = S.logs[k], had = !!cur;
  const next = { date: k, m: { ...(cur?.m || {}) }, d: { ...(cur?.d || {}) } };
  const patch = { date: k };
  if (mins !== undefined) { next.m[id] = Math.max(0, Math.round(mins)); patch.m = { [id]: next.m[id] }; }
  if (done !== undefined) { next.d[id] = done; patch.d = { [id]: done }; }
  S.logs[k] = next;
  rerender();
  write('log/' + k, () => F.setDoc(logRef(k), had ? patch : next, { merge: true }));
}
export const addMins = (id, n, k = today()) => setLog(k, id, logged(k, id) + n);

export function toggleDone(t) {
  const k = today();
  if (t.once) {
    t.done = !t.done;
    write('task/' + t.id, () => F.updateDoc(taskRef(t.id), { done: t.done }));
    rerender();
  } else {
    setLog(k, t.id, undefined, !isDone(k, t));
  }
}

/** Planned vs done minutes for a day. Limits (cap tasks) are left out. */
export function dayStats(d) {
  const k = key(d);
  let plan = 0, done = 0, total = 0;
  for (const t of S.tasks) {
    if (t.cap) continue;
    total += logged(k, t.id);
    const m = minsOn(t, d);
    if (!m) continue;
    plan += m;
    done += isDone(k, t) ? m : Math.min(m, logged(k, t.id));
  }
  return { plan, done, total, pct: plan ? done / plan : 0 };
}

/** Days in a row (ending today or yesterday) with at least 70% of planned time done. */
export function streak() {
  let n = 0, d = new Date();
  if (dayStats(d).pct < 0.7) d = addDays(d, -1);
  for (let i = 0; i < 365; i++, d = addDays(d, -1)) {
    const s = dayStats(d);
    if (!s.plan) continue;
    if (s.pct >= 0.7) n++; else break;
  }
  return n;
}

/** Human summary of a task's schedule, e.g. "Mon–Fri 2h 15m · Sat–Sun 3h · until 14 Feb". */
export function schedule(t) {
  if (t.once) return 'One-time · ' + t.date + (t.mins ? ' · ' + fm(t.mins) : '');
  const groups = {};
  ORDER.forEach(d => { const m = t.mins?.[d]; if (m) (groups[m] = groups[m] || []).push(d); });
  const parts = Object.entries(groups).map(([m, ds]) => {
    const j = ds.join();
    const lab = ds.length === 7 ? 'Daily' : j === '1,2,3,4,5' ? 'Mon–Fri' : j === '6,0' ? 'Sat–Sun' : ds.map(d => DN[d]).join(' ');
    return lab + ' ' + fm(+m);
  });
  const span = t.from ? ' · ' + shortDate(t.from) + ' to ' + shortDate(t.until) : t.until ? ' · until ' + shortDate(t.until) : '';
  return (t.cap ? 'Limit · ' : '') + (parts.join(' · ') || 'No days set') + span;
}

/** Adds the default plan (config.js PLAN). Only when the user has no tasks. */
export function loadPlan() {
  if (!S.tasksLoaded || S.tasks.length) { toast('Your tasks are still loading'); return; }
  const base = Date.now().toString(36);
  PLAN.forEach((p, i) => {
    const id = 't' + base + i, doc = { kind: 'task', updated: Date.now(), cap: !!p.cap, ...p };
    S.tasks.push({ ...doc, id });
    write('task/' + id, () => F.setDoc(taskRef(id), doc));
  });
  rerender();
  toast('Plan loaded: ' + PLAN.length + ' tasks');
}

/** The owner's account gets the plan automatically, once, the first time it has no tasks. */
export function autoPlan() {
  if (S.email !== OWNER || S.seeding || !S.tasksLoaded || !S.metaLoaded || S.tasks.length || S.meta.seeded) return;
  S.seeding = true;
  loadPlan();
  S.meta = { ...S.meta, seeded: true };
  write('meta', () => F.setDoc(userRef(), { seeded: true }, { merge: true }));
  toast('Your schedule is ready');
}
