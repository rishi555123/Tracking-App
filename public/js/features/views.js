// The three tracker screens (Today, Week, Tasks), the header ring and the bottom navigation.
import { S } from '../core/state.js';
import { $, esc, key, parse, addDays, fm } from '../core/utils.js';
import { CAT, CATS, DN } from '../config.js';
import { ICON } from '../ui/icons.js';
import { minsOn, logged, isDone, dayStats, streak, schedule, toggleDone, loadPlan } from './tasks.js';
import { startTimer, drawTimer } from './timer.js';
import { openTask } from './task-form.js';
import { openLog, fillLog } from './log-sheet.js';

const VIEWS = ['today', 'week', 'tasks'];
const TITLES = { today: 'Today', week: 'Your week', tasks: 'Your tasks' };
const byArea = (a, b) => (CAT[a.cat]?.i ?? 9) - (CAT[b.cat]?.i ?? 9);

/** One task row. mode 'list' = Tasks screen (no buttons), otherwise Today screen. */
function card(t, k, mode) {
  const c = CAT[t.cat] || CAT.other, list = mode === 'list';
  const target = list ? 0 : minsOn(t, parse(k)), got = logged(k, t.id), done = isDone(k, t);
  const running = S.meta.timer?.tid === t.id;
  let sub, pct = 0, over = false;
  if (list) sub = esc(c.n) + ' · ' + esc(schedule(t));
  else if (t.cap) { pct = target ? got / target * 100 : 0; over = got > target; sub = fm(got) + ' of ' + fm(target) + ' max' + (over ? ' · over by ' + fm(got - target) : ''); }
  else { pct = done ? 100 : target ? got / target * 100 : (got ? 100 : 0); sub = esc(c.n) + ' · ' + fm(got) + (target ? ' / ' + fm(target) : '') + (t.once && t.date < k ? ' · due ' + esc(t.date) : ''); }

  let html = '<div class="card' + (done && !list ? ' done' : '') + '" data-id="' + esc(t.id) + '" style="--c:' + c.c + '">' +
    '<div class="main" data-act="' + (list ? 'edit' : 'log') + '"><div class="t"><span class="tag"></span>' + esc(t.title) + '</div><div class="sub">' + sub + '</div>' +
    (list ? '' : '<div class="bar' + (over ? ' over' : '') + '"><i style="width:' + Math.min(100, pct).toFixed(1) + '%"></i></div>') + '</div>';
  if (!list) {
    html += '<button class="ib play' + (running ? ' on' : '') + '" data-act="timer" aria-label="' + (running ? 'Stop' : 'Start') + ' timer for ' + esc(t.title) + '">' + (running ? ICON.stop : ICON.play) + '</button>';
    if (!t.cap) html += '<button class="ib chk' + (done ? ' on' : '') + '" data-act="done" aria-label="Mark ' + esc(t.title) + ' done" aria-pressed="' + done + '">' + ICON.check + '</button>';
  }
  return html + '</div>';
}

const emptyHTML = () => '<div class="empty"><b>No tasks yet</b>Load the placement prep plan (DSA, internship, fundamentals, projects and more) or add your own.<div class="row"><button class="btn" data-act="plan">Load my plan</button><button class="btn ghost" data-act="new">Add a task</button></div></div>';

function renderHeader(now) {
  $('h-title').textContent = TITLES[S.view];
  $('h-date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const s = dayStats(now);
  $('h-done').textContent = fm(s.total);
  $('h-plan').textContent = fm(s.plan);
  $('h-streak').textContent = streak();
  $('ring-pct').textContent = Math.round(s.pct * 100) + '%';
  $('ring-arc').setAttribute('stroke-dasharray', (Math.min(1, s.pct) * 263.9).toFixed(1) + ' 264');
}

function renderToday(now, k) {
  const list = S.tasks
    .filter(t => !t.cap && (minsOn(t, now) > 0 || (t.once && (t.date === k || (t.date < k && !t.done)))))
    .sort((a, b) => (isDone(k, a) - isDone(k, b)) || byArea(a, b));
  const caps = S.tasks.filter(t => t.cap && minsOn(t, now) > 0);
  $('today-count').textContent = list.length ? list.filter(t => isDone(k, t)).length + ' of ' + list.length + ' done' : '';
  $('today-list').innerHTML = list.length ? list.map(t => card(t, k)).join('') : (S.tasksLoaded ? emptyHTML() : '');
  $('limits-h').hidden = !caps.length;
  $('limits-list').innerHTML = caps.map(t => card(t, k)).join('');
}

function renderTasks(k) {
  const list = [...S.tasks].sort((a, b) => byArea(a, b) || a.title.localeCompare(b.title));
  $('tasks-count').textContent = list.length ? list.length + ' tasks' : '';
  $('tasks-list').innerHTML = list.length ? list.map(t => card(t, k, 'list')).join('') : (S.tasksLoaded ? emptyHTML() : '');
}

function renderWeek() {
  const now = new Date(), k = key(now);
  const mon = addDays(now, -((now.getDay() + 6) % 7) + S.weekOff * 7), sun = addDays(mon, 6);
  const fmtD = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  $('wk-label').textContent = S.weekOff === 0 ? 'This week' : fmtD(mon) + ' – ' + fmtD(sun);
  $('wk-next').disabled = S.weekOff >= 0;
  $('wk-next').style.opacity = S.weekOff >= 0 ? .35 : 1;

  let tot = 0, plan = 0;
  const cat = {}, days = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), dk = key(d), st = dayStats(d);
    tot += st.total; plan += st.plan; days.push({ d, dk, st });
    for (const t of S.tasks) {
      if (t.cap) continue;
      const c = t.cat in CAT ? t.cat : 'other';
      cat[c] = cat[c] || { a: 0, p: 0 };
      cat[c].a += logged(dk, t.id);
      cat[c].p += minsOn(t, d);
    }
  }
  $('wk-total').innerHTML = esc(fm(tot)) + ' <small>of ' + esc(fm(plan)) + ' planned</small>';
  $('wk-sub').textContent = plan ? Math.round(tot / plan * 100) + '% of your planned hours' + (S.weekOff === 0 ? ' so far' : '') : 'No planned hours this week';

  const mx = Math.max(1, ...days.map(x => Math.max(x.st.plan, x.st.total)));
  $('wk-days').innerHTML = days.map(x =>
    '<div class="r' + (x.dk === k ? ' today' : '') + '"><div class="top"><span>' + DN[x.d.getDay()] + ' ' + x.d.getDate() + '</span><span>' + fm(x.st.total) + ' / ' + fm(x.st.plan) + '</span></div>' +
    '<div class="duo" style="background:linear-gradient(90deg,var(--line) ' + (x.st.plan / mx * 100).toFixed(1) + '%,var(--track) 0)"><i style="width:' + (Math.min(x.st.total, mx) / mx * 100).toFixed(1) + '%"></i></div></div>').join('');

  const cs = CATS.filter(c => cat[c.k] && (cat[c.k].a || cat[c.k].p));
  $('wk-cats').innerHTML = cs.length ? cs.map(c => {
    const v = cat[c.k];
    return '<div class="r" style="--c:' + c.c + '"><div class="top"><span><span class="tag"></span>' + esc(c.n) + '</span><span>' + fm(v.a) + ' / ' + fm(v.p) + '</span></div>' +
      '<div class="duo"><i style="width:' + (v.p ? Math.min(100, v.a / v.p * 100) : v.a ? 100 : 0).toFixed(1) + '%"></i></div></div>';
  }).join('') : '<div style="color:var(--mut)">Nothing logged yet.</div>';
}

/** Redraws whatever is on screen. Registered with setRenderer() in main.js. */
export function render() {
  const now = new Date(), k = key(now);
  renderHeader(now);
  drawTimer();
  if (S.view === 'today') renderToday(now, k);
  if (S.view === 'tasks') renderTasks(k);
  if (S.view === 'week') renderWeek();
  if (S.logTid) fillLog();
}

/** Switches screen based on the URL hash (#today, #week, #tasks). */
export function route() {
  const h = location.hash.slice(1);
  S.view = VIEWS.includes(h) ? h : 'today';
  VIEWS.forEach(v => { $('v-' + v).hidden = v !== S.view; });
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.v === S.view));
  $('fab').hidden = !S.uid || S.view === 'week';
  render();
}

export function initViews() {
  addEventListener('hashchange', route);
  $('wk-prev').addEventListener('click', () => { S.weekOff--; renderWeek(); });
  $('wk-next').addEventListener('click', () => { if (S.weekOff < 0) { S.weekOff++; renderWeek(); } });

  // All task buttons use data-act so one listener handles every card.
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const act = a.dataset.act;
    if (act === 'new') return openTask();
    if (act === 'plan') return loadPlan();
    const t = S.tasks.find(x => x.id === a.closest('[data-id]')?.dataset.id);
    if (!t) return;
    if (act === 'edit') openTask(t);
    if (act === 'log') openLog(t);
    if (act === 'timer') startTimer(t.id);
    if (act === 'done') toggleDone(t);
  });
}
