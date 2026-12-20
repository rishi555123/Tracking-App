// Database paths and safe writes.
//
// Firestore layout:
//   users/{uid}                 { timer, seeded }          one per user (private)
//   users/{uid}/tasks/{taskId}  task                        (private)
//   users/{uid}/logs/{date}     { date, m:{}, d:{} }        minutes + done per day (private)
//   profiles/{uid}              { name, email, joined, lastSeen }   readable by admin
//   feedback/{id}               { uid, email, name, text, created, status, reply, repliedAt, userSeen }
//
// Access rules for all of these live in firestore.rules.
import { F, fb } from './firebase.js';
import { S } from './state.js';
import { toast } from './utils.js';

export const userRef = () => F.doc(fb.db, 'users', S.uid);
export const tasksCol = () => F.collection(fb.db, 'users', S.uid, 'tasks');
export const taskRef = id => F.doc(fb.db, 'users', S.uid, 'tasks', id);
export const logsCol = () => F.collection(fb.db, 'users', S.uid, 'logs');
export const logRef = date => F.doc(fb.db, 'users', S.uid, 'logs', date);
export const profileRef = uid => F.doc(fb.db, 'profiles', uid);
export const feedbackCol = () => F.collection(fb.db, 'feedback');
export const feedbackRef = id => F.doc(fb.db, 'feedback', id);

/** Live listener that reports cache vs server state (so we know when data is really loaded). */
export const listen = (refOrQuery, next, error) => F.onSnapshot(refOrQuery, { includeMetadataChanges: true }, next, error);

const queues = {};
/**
 * Runs writes to the same document one after another (never overlapping) and
 * shows one friendly message if a write fails.
 */
export function write(name, fn) {
  queues[name] = (queues[name] || Promise.resolve()).then(fn).catch(e => {
    console.warn(e);
    toast(e && e.code === 'resource-exhausted' ? 'Daily free limit reached. Try again tomorrow.' : 'Could not save. Check your connection.');
  });
  return queues[name];
}

export const newId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
