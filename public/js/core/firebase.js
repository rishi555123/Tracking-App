// Firebase setup. The only file that imports the Firebase SDK.
// To upgrade the SDK, change the version number in these three URLs.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import * as A from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import * as F from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

export { A, F };

/** Filled in by initFirebase(). */
export const fb = { app: null, auth: null, db: null };

/**
 * Connects to Firebase. On Firebase Hosting the project settings come from /__/firebase/init.json
 * automatically. Anywhere else, set window.FIREBASE_CONFIG before this runs.
 * Returns false if no settings were found.
 */
export async function initFirebase() {
  let cfg = window.FIREBASE_CONFIG;
  if (!cfg) {
    try { const r = await fetch('/__/firebase/init.json'); if (r.ok) cfg = await r.json(); } catch (e) { /* offline or not on Hosting */ }
  }
  if (!cfg) return false;
  fb.app = initializeApp(cfg);
  fb.auth = A.getAuth(fb.app);
  try {
    // Keeps a copy of the data on the device so the app works offline.
    fb.db = F.initializeFirestore(fb.app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    fb.db = F.getFirestore(fb.app);
  }
  return true;
}
