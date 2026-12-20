// Admin screen (only for config.ADMIN): list of users + messages with acknowledge / reply / resolve.
// The admin never sees anyone's tasks or hours; firestore.rules enforces that too.
import { A, F, fb } from '../core/firebase.js';
import { S, addSub } from '../core/state.js';
import { feedbackCol, feedbackRef } from '../core/store.js';
import { $, esc, ago, longDate, toast, confirmTap } from '../core/utils.js';
import { ACK_TEXT } from '../config.js';

const STATUS = { open: 'Open', ack: 'Acknowledged', resolved: 'Resolved' };
const AVATAR = ['#2f5bff', '#0f9d76', '#8a5cf6', '#e08a00', '#ff5a36', '#0ea5b7', '#e0457b'];
const statusOf = m => m.status || 'open';
const nameOf = p => p.name || (p.email || '?').split('@')[0];
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); };

/* ---------- users ---------- */
function renderUsers() {
  const q = $('a-q').value.trim().toLowerCase(), t0 = startOfToday();
  $('a-total').textContent = S.profiles.length;
  $('a-today').textContent = S.profiles.filter(p => p.lastSeen >= t0).length;
  const list = S.profiles.filter(p => !q || (p.name || '').toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q));
  $('a-count').textContent = list.length + (q ? ' found' : '');
  $('a-list').innerHTML = list.length ? list.map(p => {
    const nm = nameOf(p);
    return '<div class="urow"><div class="av" style="background:' + AVATAR[(nm.charCodeAt(0) || 0) % AVATAR.length] + '">' + esc(nm[0].toUpperCase()) + '</div>' +
      '<div class="u"><div class="n">' + esc(nm) + '</div><div class="e">' + esc(p.email) + '</div></div>' +
      '<div class="m"><b>' + (p.lastSeen >= t0 ? '<span class="on-dot"></span>' : '') + esc(ago(p.lastSeen)) + '</b>joined ' + esc(longDate(p.joined)) + '</div></div>';
  }).join('') : '<div class="empty"><b>' + (q ? 'No match' : 'No users yet') + '</b>' + (q ? 'Try another name or email.' : 'People appear here after they open the app.') + '</div>';
}

/* ---------- messages ---------- */
function msgRow(m) {
  const st = statusOf(m), open = S.replyOpen === m.id;
  let h = '<div class="fbrow" data-mid="' + esc(m.id) + '">' +
    '<div class="top"><div class="who">' + esc(nameOf(m)) + '<small>' + esc(m.email) + ' · ' + esc(ago(m.created)) + '</small></div><span class="chip s-' + st + '">' + STATUS[st] + '</span></div>' +
    '<p>' + esc(m.text) + '</p>';
  if (m.reply) h += '<div class="reply"><b>Your reply · ' + esc(ago(m.repliedAt)) + (m.userSeen ? ' · read' : '') + '</b><p>' + esc(m.reply) + '</p></div>';
  if (open) {
    h += '<div class="rform"><label class="sr" for="r-' + esc(m.id) + '">Reply</label>' +
      '<textarea class="in" id="r-' + esc(m.id) + '" rows="3" maxlength="2000" placeholder="Write a reply">' + esc(S.drafts[m.id] ?? '') + '</textarea>' +
      '<div class="acts"><button type="button" class="btn ghost" data-ma="cancel">Cancel</button><button type="button" class="btn" data-ma="send">Send reply</button></div></div>';
  }
  h += '<div class="mact">' +
    (st === 'open' ? '<button type="button" class="primary" data-ma="ack">Acknowledge</button>' : '') +
    (open ? '' : '<button type="button" data-ma="reply">' + (m.reply ? 'Edit reply' : 'Reply') + '</button>') +
    (st !== 'resolved' ? '<button type="button" data-ma="resolve">Mark resolved</button>' : '<button type="button" data-ma="reopen">Reopen</button>') +
    '<button type="button" class="danger" data-ma="del">Delete</button></div></div>';
  return h;
}

function renderMsgs() {
  const counts = { open: 0, ack: 0, resolved: 0 };
  S.msgs.forEach(m => counts[statusOf(m)]++);
  $('a-open').textContent = counts.open;
  ['open', 'ack', 'resolved'].forEach(k => { $('mt-' + k).textContent = counts[k] || ''; });
  $('mt-all').textContent = S.msgs.length || '';
  $('m-count').textContent = S.msgs.length ? S.msgs.length + ' total' : '';

  // Keep the reply box focused if the list redraws while typing.
  const active = document.activeElement, typing = active?.id?.startsWith('r-') ? active.id : null, caret = typing ? active.selectionEnd : 0;
  const list = S.mTab === 'all' ? S.msgs : S.msgs.filter(m => statusOf(m) === S.mTab);
  $('m-list').innerHTML = list.length ? list.map(msgRow).join('')
    : '<div class="empty"><b>' + (S.mTab === 'open' ? 'All caught up' : 'Nothing here') + '</b>' + (S.mTab === 'open' ? 'New messages from Help & feedback show up here.' : 'No messages in this list.') + '</div>';
  if (typing && $(typing)) { $(typing).focus(); $(typing).setSelectionRange(caret, caret); }
}

const update = (id, patch, done) => F.updateDoc(feedbackRef(id), patch).then(() => done && toast(done)).catch(e => { console.warn(e); toast('Could not save. Check your connection.'); });

function onMsgClick(e) {
  const b = e.target.closest('[data-ma]'); if (!b) return;
  const id = b.closest('[data-mid]').dataset.mid, m = S.msgs.find(x => x.id === id); if (!m) return;
  const act = b.dataset.ma, now = Date.now();
  if (act === 'ack') update(id, { status: 'ack', userSeen: false, ...(m.reply ? {} : { reply: ACK_TEXT, repliedAt: now }) }, 'Acknowledged');
  if (act === 'reply') { S.replyOpen = id; S.drafts[id] ??= m.reply || ''; renderMsgs(); $('r-' + id)?.focus(); }
  if (act === 'cancel') { S.replyOpen = null; renderMsgs(); }
  if (act === 'send') {
    const text = (S.drafts[id] || '').trim();
    if (!text) { toast('Write a reply first'); return; }
    S.replyOpen = null; delete S.drafts[id];
    update(id, { reply: text, repliedAt: now, userSeen: false, status: statusOf(m) === 'open' ? 'ack' : statusOf(m) }, 'Reply sent');
    renderMsgs();
  }
  if (act === 'resolve') update(id, { status: 'resolved', userSeen: false }, 'Marked resolved');
  if (act === 'reopen') update(id, { status: 'open' }, 'Reopened');
  if (act === 'del' && confirmTap(b)) F.deleteDoc(feedbackRef(id)).then(() => toast('Message deleted')).catch(() => toast('Could not delete'));
}

/** Starts the live lists (called after the admin signs in). */
export function startAdmin() {
  renderUsers(); renderMsgs();
  const fail = (el, what) => e => { console.warn(e); $(el).innerHTML = '<div class="empty"><b>Could not load ' + what + '</b>Deploy the latest rules with firebase deploy.</div>'; };
  addSub(F.onSnapshot(F.query(F.collection(fb.db, 'profiles'), F.orderBy('lastSeen', 'desc')),
    s => { S.profiles = s.docs.map(d => ({ ...d.data(), id: d.id })); renderUsers(); }, fail('a-list', 'users')));
  addSub(F.onSnapshot(F.query(feedbackCol(), F.orderBy('created', 'desc'), F.limit(300)),
    s => { S.msgs = s.docs.map(d => ({ ...d.data(), id: d.id })); renderMsgs(); }, fail('m-list', 'messages')));
}

export function initAdmin() {
  $('a-q').addEventListener('input', renderUsers);
  $('m-tabs').addEventListener('change', e => { S.mTab = e.target.value; S.replyOpen = null; renderMsgs(); });
  $('m-list').addEventListener('click', onMsgClick);
  $('m-list').addEventListener('input', e => { if (e.target.id?.startsWith('r-')) S.drafts[e.target.id.slice(2)] = e.target.value; });
  $('a-out').addEventListener('click', () => A.signOut(fb.auth));
}
