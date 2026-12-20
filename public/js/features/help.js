// Help & feedback for normal users: send a message, see your past messages and the admin's replies.
import { F } from '../core/firebase.js';
import { S, addSub } from '../core/state.js';
import { feedbackCol, feedbackRef } from '../core/store.js';
import { $, esc, ago, toast } from '../core/utils.js';
import { openSheet, closeSheet, whenClosed } from '../ui/sheets.js';

const LABEL = { open: 'Sent', ack: 'Seen by team', resolved: 'Resolved' };
let highlight = new Set();   // replies that were unread when the sheet opened

const unread = () => S.myMsgs.filter(m => m.userSeen === false);

function renderMyMsgs() {
  $('help-dot').hidden = !unread().length;
  $('my-msgs').innerHTML = S.myMsgs.length ? S.myMsgs.map(m => {
    const st = m.status || 'open';
    return '<div class="fbrow' + (highlight.has(m.id) ? ' unread' : '') + '">' +
      '<div class="top"><div class="who">' + esc(ago(m.created)) + '</div><span class="chip s-' + st + '">' + LABEL[st] + '</span></div>' +
      '<p>' + esc(m.text) + '</p>' +
      (m.reply ? '<div class="reply"><b>Reply from Prep tracker · ' + esc(ago(m.repliedAt)) + '</b><p>' + esc(m.reply) + '</p></div>' : '') +
      '</div>';
  }).join('') : '<div class="empty" style="padding:16px">No messages yet.</div>';
}

/** Marks replies as read once the user has opened Help. */
function markSeen() {
  unread().forEach(m => {
    m.userSeen = true;
    F.updateDoc(feedbackRef(m.id), { userSeen: true }).catch(e => console.warn(e));
  });
  $('help-dot').hidden = true;
}

async function send(e) {
  e.preventDefault();
  const text = $('f-fb').value.trim();
  if (!text) { toast('Write a message first'); return; }
  if (!S.user) { toast('Sign in first'); return; }
  $('fb-send').disabled = true;
  try {
    const d = { uid: S.user.uid, email: S.user.email || '', text, created: Date.now(), status: 'open' };
    if (S.user.displayName) d.name = S.user.displayName;
    await F.setDoc(F.doc(feedbackCol()), d);
    $('f-fb').value = '';
    closeSheet('s-help');
    toast('Thanks! Your message was sent.');
  } catch (err) { console.warn(err); toast('Could not send. Check your connection.'); }
  $('fb-send').disabled = false;
}

/** Listens to this user's own messages (called after sign-in). */
export function startHelp() {
  const q = F.query(feedbackCol(), F.where('uid', '==', S.uid));
  addSub(F.onSnapshot(q, s => {
    S.myMsgs = s.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => (b.created || 0) - (a.created || 0));
    renderMyMsgs();
    if ($('s-help').classList.contains('on')) markSeen();
  }, e => console.warn(e)));
}

export function initHelp() {
  $('help-btn').addEventListener('click', () => {
    highlight = new Set(unread().map(m => m.id));
    renderMyMsgs();
    openSheet('s-help');
    markSeen();
  });
  whenClosed('s-help', () => { highlight = new Set(); });
  $('f-help').addEventListener('submit', send);
}
