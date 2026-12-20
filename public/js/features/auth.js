// Sign in, create account, forgot password, sign out, and the user's profile record.
import { A, F, fb } from '../core/firebase.js';
import { S } from '../core/state.js';
import { profileRef } from '../core/store.js';
import { $ } from '../core/utils.js';
import { ADMIN } from '../config.js';
import { stopTimer } from './timer.js';

const ERRORS = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'No account with this email. Tap Create account.',
  'auth/email-already-in-use': 'This email already has an account. Tap Sign in.',
  'auth/weak-password': 'Password needs at least 6 characters.',
  'auth/invalid-email': 'That email address looks wrong.',
  'auth/missing-password': 'Enter your password.',
  'auth/missing-email': 'Type your email first.',
  'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
  'auth/network-request-failed': 'No internet connection. Try again.',
  'auth/operation-not-allowed': 'Email sign-in is not turned on in Firebase yet.',
};
const showError = e => { console.warn(e); $('l-err').textContent = ERRORS[e?.code] || 'Sign-in failed. Please try again.'; };
const isCreate = () => $('lm-up').checked;

/** Saves name, email, joined and last-active time so the admin can see who uses the app. */
export function writeProfile(u, name) {
  if (!u?.uid || !u.email || u.email.toLowerCase() === ADMIN) return;
  const d = { email: u.email, joined: Date.parse(u.metadata?.creationTime) || Date.now(), lastSeen: Date.now() };
  const n = name || u.displayName;
  if (n) d.name = n;
  F.setDoc(profileRef(u.uid), d, { merge: true }).catch(e => console.warn(e));
}

function syncMode() {
  const up = isCreate();
  $('l-name').hidden = !up;
  $('l-forgot').hidden = up;
  $('l-go').textContent = up ? 'Create account' : 'Sign in';
  $('l-pass').autocomplete = up ? 'new-password' : 'current-password';
  $('l-err').textContent = ''; $('l-ok').textContent = '';
}

async function submit(e) {
  e.preventDefault();
  $('l-err').textContent = '';
  const email = $('l-email').value.trim(), pass = $('l-pass').value;
  if (!email || !pass) { $('l-err').textContent = 'Enter your email and password.'; return; }
  $('l-go').disabled = true;
  try {
    if (isCreate()) {
      const c = await A.createUserWithEmailAndPassword(fb.auth, email, pass);
      const name = $('l-name').value.trim();
      if (name) { await A.updateProfile(c.user, { displayName: name }); $('who').textContent = name; }
      writeProfile(c.user, name);
    } else {
      await A.signInWithEmailAndPassword(fb.auth, email, pass);
    }
    $('l-pass').value = '';
  } catch (err) { showError(err); }
  $('l-go').disabled = false;
}

async function forgot() {
  $('l-err').textContent = ''; $('l-ok').textContent = '';
  const email = $('l-email').value.trim();
  if (!email) { $('l-err').textContent = 'Type your email above, then tap Forgot password.'; $('l-email').focus(); return; }
  $('l-forgot').disabled = true;
  const sent = 'If an account exists for ' + email + ', a reset link is on its way. Check your inbox and spam folder.';
  try { await A.sendPasswordResetEmail(fb.auth, email); $('l-ok').textContent = sent; }
  catch (err) { if (err?.code === 'auth/user-not-found') $('l-ok').textContent = sent; else showError(err); }
  $('l-forgot').disabled = false;
}

export function signOut() {
  if (S.meta.timer) stopTimer(true);
  return A.signOut(fb.auth);
}

export function initAuthUI() {
  $('lm-in').addEventListener('change', syncMode);
  $('lm-up').addEventListener('change', syncMode);
  $('l-form').addEventListener('submit', submit);
  $('l-forgot').addEventListener('click', forgot);
  $('sign-out').addEventListener('click', signOut);
}
