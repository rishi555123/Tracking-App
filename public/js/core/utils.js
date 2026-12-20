// Small helpers used everywhere: DOM lookup, escaping, dates, formatting, toast.

export const $ = id => document.getElementById(id);

/** Escape text before putting it inside HTML. Use for every value that comes from users or the database. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Local date as YYYY-MM-DD (never use toISOString: that is UTC). */
export const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const today = () => key(new Date());

/** Minutes → "45m", "2h", "1h 30m". */
export const fm = m => { m = Math.round(m || 0); if (m < 60) return m + 'm'; const h = Math.floor(m / 60), r = m % 60; return r ? h + 'h ' + r + 'm' : h + 'h'; };

/** "12 Jan" from YYYY-MM-DD. */
export const shortDate = k => parse(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
/** "12 Jan 2027" from a timestamp. */
export const longDate = t => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** Timestamp → "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago". */
export const ago = t => {
  if (!t) return 'never';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' h ago';
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : d + ' days ago';
};

/** Short message at the bottom of the screen. */
export function toast(text) {
  const e = $('toast');
  e.textContent = text;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 2200);
}

/** Two-tap confirm for destructive buttons: first tap changes the label, second tap runs. */
export function confirmTap(btn, label = 'Tap again') {
  if (btn.dataset.sure === '1') { btn.dataset.sure = ''; btn.textContent = btn.dataset.label || btn.textContent; return true; }
  btn.dataset.label = btn.textContent;
  btn.dataset.sure = '1';
  btn.textContent = label;
  setTimeout(() => { if (btn.dataset.sure === '1') { btn.dataset.sure = ''; btn.textContent = btn.dataset.label; } }, 3000);
  return false;
}
