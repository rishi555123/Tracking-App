// "Log time" sheet that opens when you tap a task on the Today screen.
import { S } from '../core/state.js';
import { $, esc, fm, today, toast } from '../core/utils.js';
import { CAT } from '../config.js';
import { openSheet, closeSheet, whenClosed } from '../ui/sheets.js';
import { minsOn, logged, addMins, setLog } from './tasks.js';
import { openTask } from './task-form.js';

export function openLog(t) { S.logTid = t.id; fillLog(); openSheet('s-log'); }

/** Redraws the sheet's numbers (called on every render while it is open). */
export function fillLog() {
  const t = S.tasks.find(x => x.id === S.logTid);
  if (!t) { closeSheet('s-log'); return; }
  const got = logged(today(), t.id), target = minsOn(t, new Date());
  $('sl-h').textContent = t.title;
  $('l-now').innerHTML = esc(fm(got)) + ' <small>' + (target ? (t.cap ? 'of ' + esc(fm(target)) + ' max' : 'of ' + esc(fm(target)) + ' today') : 'today') + '</small>';
  const bar = $('l-bar');
  bar.style.setProperty('--c', (CAT[t.cat] || CAT.other).c);
  bar.classList.toggle('over', !!t.cap && got > target);
  bar.firstChild.style.width = (target ? Math.min(100, got / target * 100) : 0) + '%';
  if (document.activeElement !== $('f-logmin')) $('f-logmin').placeholder = Math.round(got);
}

export function initLogSheet() {
  whenClosed('s-log', () => { S.logTid = null; });
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => { if (S.logTid) addMins(S.logTid, +b.dataset.add); }));
  $('f-log').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('f-logmin').value;
    if (v === '' || !S.logTid) return;
    setLog(today(), S.logTid, +v);
    $('f-logmin').value = '';
    toast('Saved');
  });
  $('l-edit').addEventListener('click', () => {
    const t = S.tasks.find(x => x.id === S.logTid);
    closeSheet('s-log');
    if (t) openTask(t);
  });
}
