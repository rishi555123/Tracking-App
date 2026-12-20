// App-wide settings. Change values here, not inside the feature files.

/** This account gets the full default plan loaded automatically the first time it signs in. */
export const OWNER = 'rishi.srighakollapu@gmail.com';

/** Signing in with this email opens the admin screen (users + messages) instead of the tracker.
 *  Must match isAdmin() in firestore.rules. */
export const ADMIN = 'admin@gmail.com';

/** Default text sent when the admin taps "Acknowledge" on a message. */
export const ACK_TEXT = 'Thanks for reaching out! We got your message and are looking into it.';

/** Task areas: key, label, colour. The order here is the order tasks are sorted in. */
export const CATS = [
  { k: 'dsa', n: 'DSA', c: '#2f5bff' },
  { k: 'intern', n: 'Internship', c: '#0f9d76' },
  { k: 'cs', n: 'CS fundamentals', c: '#8a5cf6' },
  { k: 'sd', n: 'System design', c: '#e08a00' },
  { k: 'proj', n: 'Projects', c: '#ff5a36' },
  { k: 'reas', n: 'Reasoning', c: '#0ea5b7' },
  { k: 'content', n: 'Content', c: '#e0457b' },
  { k: 'club', n: 'CSI / HackerRank', c: '#7c6f5b' },
  { k: 'other', n: 'Other', c: '#64748b' },
];
export const CAT = Object.fromEntries(CATS.map((c, i) => [c.k, { ...c, i }]));

/** Day names, indexed like Date.getDay() (0 = Sunday). */
export const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Display order of days: Monday first. */
export const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Default plan offered by "Load my plan". mins = minutes per day, Sunday first. */
export const PLAN = [
  { title: 'DSA practice', cat: 'dsa', mins: [180, 135, 135, 135, 135, 135, 180] },
  { title: 'Internship work + sync', cat: 'intern', mins: [0, 195, 195, 195, 195, 195, 0] },
  { title: 'CS fundamentals', cat: 'cs', mins: [120, 60, 60, 60, 60, 60, 0] },
  { title: 'Projects (rebuild + learn)', cat: 'proj', mins: [180, 45, 0, 45, 0, 45, 180] },
  { title: 'System design / LLD', cat: 'sd', mins: [0, 0, 45, 0, 45, 0, 90] },
  { title: 'Reasoning', cat: 'reas', mins: [0, 20, 20, 20, 20, 20, 0] },
  { title: 'Insta content', cat: 'content', mins: [0, 30, 30, 30, 30, 30, 120] },
  { title: 'HackerRank ambassador', cat: 'club', mins: [90, 0, 0, 0, 0, 0, 0] },
  { title: 'Weekly review', cat: 'other', mins: [30, 0, 0, 0, 0, 0, 0] },
  { title: 'Social media', cat: 'other', mins: [90, 50, 50, 50, 50, 50, 90], cap: true },
];
