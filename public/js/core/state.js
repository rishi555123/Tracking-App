// The app's in-memory state. Feature modules read and change S, then call rerender().

export const S = {
  user: null,        // Firebase user object, or null when signed out
  uid: null,         // set only for normal (tracker) users
  email: '',

  // tracker data
  tasks: [],         // [{id, title, cat, mins[7] | once/date, cap, from, until, ...}]
  tasksLoaded: false,
  logs: {},          // { 'YYYY-MM-DD': { m: {taskId: minutes}, d: {taskId: true} } }
  meta: {},          // users/{uid} doc: { timer, seeded }
  metaLoaded: false,
  seeding: false,

  // UI
  view: 'today',     // today | week | tasks
  weekOff: 0,        // 0 = this week, -1 = last week...
  logTid: null,      // task open in the log sheet
  editId: null,      // task open in the task form

  // help & feedback (user side)
  myMsgs: [],

  // admin
  profiles: [],
  msgs: [],
  mTab: 'open',
  replyOpen: null,   // message id with the reply box open
  drafts: {},        // unsent reply text per message id
};

let renderer = () => {};
/** main.js registers the function that redraws the tracker. */
export const setRenderer = fn => { renderer = fn; };
export const rerender = () => renderer();

/** Live database listeners for the signed-in account; all stopped on sign-out. */
const subs = [];
export const addSub = unsub => subs.push(unsub);
export const clearSubs = () => { while (subs.length) subs.pop()(); };

/** Forget everything about the previous account. */
export function resetSession() {
  Object.assign(S, {
    user: null, uid: null, email: '',
    tasks: [], tasksLoaded: false, logs: {}, meta: {}, metaLoaded: false, seeding: false,
    logTid: null, editId: null, myMsgs: [], profiles: [], msgs: [], replyOpen: null, drafts: {},
  });
}
