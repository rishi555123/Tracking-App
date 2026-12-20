// Pop-up panels that slide up from the bottom (task form, log time, help).
import { $ } from '../core/utils.js';

const onClose = {};
/** Run fn whenever the sheet with this id closes. */
export const whenClosed = (id, fn) => { onClose[id] = fn; };

export function openSheet(id) {
  $(id).classList.add('on');
  setTimeout(() => $(id).querySelector('input,textarea,button')?.focus(), 50);
}

export function closeSheet(id) {
  $(id).classList.remove('on');
  onClose[id]?.();
}

export const closeAllSheets = () => document.querySelectorAll('.sheet.on').forEach(s => closeSheet(s.id));

export function initSheets() {
  // Tap the dark background or any [data-close] button to close.
  document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => {
    if (e.target === s || e.target.closest('[data-close]')) closeSheet(s.id);
  }));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeAllSheets(); });
}
