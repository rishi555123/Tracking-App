// "New task" / "Edit task" sheet.
import { F } from '../core/firebase.js';
import { S, rerender } from '../core/state.js';
import { write, taskRef, newId } from '../core/store.js';
import { $, esc, fm, today, toast, confirmTap } from '../core/utils.js';
import { CATS, DN, ORDER } from '../config.js';
import { openSheet, closeSheet } from '../ui/sheets.js';
import { stopTimer } from './timer.js';

const isWeekend = d => d === 0 || d === 6;
const isRepeating = () => $('f-ty-r').checked;

function syncType() { $('f-rep').hidden = !isRepeating(); $('f-one').hidden = isRepeating(); }
function syncSpan() { const s = $('f-span').value; $('f-spand').hidden = s === 'always'; $('f-fromw').hidden = s !== 'range'; }

/** Open the form empty (new task) or filled in (edit). */
export function openTask(t) {
  S.editId = t ? t.id : null;
  $('st-h').textContent = t ? 'Edit task' : 'New task';
  $('f-del').hidden = !t;
  $('f-title').value = t?.title || '';
  $('f-cat').value = t?.cat || 'dsa';
  $('f-ty-r').checked = !t?.once; $('f-ty-o').checked = !!t?.once; syncType();
  const m = t && !t.once ? t.mins : [0, 0, 0, 0, 0, 0, 0];
  ORDER.forEach(d => { $('f-m' + d).value = m[d] || ''; });
  $('f-cap').checked = !!t?.cap;
  $('f-span').value = t?.from ? 'range' : t?.until ? 'until' : 'always';
  $('f-from').value = t?.from || today(); $('f-until').value = t?.until || ''; syncSpan();
  $('f-date').value = t?.once ? t.date : today(); $('f-omin').value = t?.once && t.mins ? t.mins : '';
  openSheet('s-task');
}

function save(e) {
  e.preventDefault();
  const title = $('f-title').value.trim();
  if (!title) return;
  const doc = { kind: 'task', title, cat: $('f-cat').value, updated: Date.now() };
  if (isRepeating()) {
    doc.mins = [0, 1, 2, 3, 4, 5, 6].map(d => Math.max(0, Math.round(+$('f-m' + d).value || 0)));
    if (!doc.mins.some(Boolean)) { toast('Add minutes for at least one day'); return; }
    doc.cap = $('f-cap').checked;
    const span = $('f-span').value, from = $('f-from').value, until = $('f-until').value;
    if (span !== 'always' && !until) { toast('Pick the end date'); return; }
    if (span === 'range' && (!from || from > until)) { toast('Start date must be before the end date'); return; }
    if (span === 'range') doc.from = from;
    if (span !== 'always') doc.until = until;
  } else {
    doc.once = true;
    doc.date = $('f-date').value || today();
    doc.mins = +$('f-omin').value || 0;
    doc.done = !!S.tasks.find(x => x.id === S.editId)?.done;
  }
  const id = S.editId || newId();
  const i = S.tasks.findIndex(x => x.id === id);
  if (i >= 0) S.tasks[i] = { ...doc, id }; else S.tasks.push({ ...doc, id });
  write('task/' + id, () => F.setDoc(taskRef(id), doc));
  toast(S.editId ? 'Task updated' : 'Task added');
  closeSheet('s-task'); $('f-task').reset(); rerender();
}

function remove() {
  const id = S.editId;
  if (!id || !confirmTap($('f-del'), 'Tap again to delete')) return;
  if (S.meta.timer?.tid === id) stopTimer(true);
  S.tasks = S.tasks.filter(x => x.id !== id);
  write('task/' + id, () => F.deleteDoc(taskRef(id)));
  closeSheet('s-task'); rerender(); toast('Task deleted');
}

export function initTaskForm() {
  $('f-cat').innerHTML = CATS.map(c => '<option value="' + c.k + '">' + esc(c.n) + '</option>').join('');
  $('f-days').innerHTML = ORDER.map(d =>
    '<div class="dr"><span>' + DN[d] + '</span>' +
    '<input class="in" id="f-m' + d + '" type="number" min="0" max="900" step="5" inputmode="numeric" placeholder="Off" aria-label="' + DN[d] + ' minutes">' +
    '<button type="button" data-copy="' + d + '">' + (isWeekend(d) ? 'Copy to weekend' : 'Copy to weekdays') + '</button></div>').join('');

  // "Copy to weekdays / weekend"
  $('f-days').addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const d = +b.dataset.copy, v = $('f-m' + d).value;
    (isWeekend(d) ? [6, 0] : [1, 2, 3, 4, 5]).forEach(x => { $('f-m' + x).value = v; });
    toast(v && +v ? 'Copied ' + fm(+v) + ' to ' + (isWeekend(d) ? 'Sat and Sun' : 'Mon to Fri') : 'Cleared ' + (isWeekend(d) ? 'the weekend' : 'weekdays'));
  });
  $('f-span').addEventListener('change', syncSpan);
  $('f-ty-r').addEventListener('change', syncType);
  $('f-ty-o').addEventListener('change', syncType);
  $('f-task').addEventListener('submit', save);
  $('f-del').addEventListener('click', remove);
  $('fab').addEventListener('click', () => openTask());
}
